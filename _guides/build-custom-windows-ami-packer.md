---
title: "Build Custom Windows AMIs with Packer (Golden Image Pipeline)"
description: "Use HashiCorp Packer to build a patched, hardened Windows Server AMI automatically: HCL template, WinRM setup, PowerShell provisioners, EC2Launch sysprep and a monthly pipeline."
category: cloud
level: Advanced
order: 8
read_time: 13
practice: aws-core
tags: [Packer, AWS, AMI, Windows Server, Automation, Advanced]
keywords: [packer windows ami, packer amazon-ebs windows winrm, packer powershell provisioner windows-restart, customize ami with packer, golden image pipeline jenkins github actions]
---

Building a golden AMI by hand means launching a server, clicking through installs, and creating an image. Do it three months later and you have forgotten half the steps. **Packer** by HashiCorp turns that process into code: the same template builds the same image every time, and you can run it monthly from a pipeline.

This guide assumes you know what an AMI is ([AMIs explained](/learn/aws-ami-explained-create-copy-share-clean-up/)) and are comfortable with PowerShell.

## How Packer builds an AMI

For the `amazon-ebs` builder, Packer does these steps for you:

1. Launches a temporary EC2 instance from a **source AMI** (for example Amazon's Windows Server 2022 Base).
2. Connects to it, using **WinRM** for Windows.
3. Runs your **provisioners**: PowerShell scripts, reboots, file copies.
4. Prepares the image for reuse (sysprep / EC2Launch).
5. Stops the instance, creates the **AMI**, and terminates the temporary instance.

If any step fails, the build fails and the temporary resources are cleaned up. Your current production AMI is never touched.

## Install Packer and give it AWS access

Install Packer from the official HashiCorp downloads (or `winget install HashiCorp.Packer` on Windows) and check it:

```powershell
packer version
```

Packer needs AWS permissions to launch and snapshot instances. Use an **IAM role** (on a build server) or a named profile for a lab. Never put access keys inside the template.

```powershell
$env:AWS_PROFILE = 'lab'          # a profile you configured with 'aws configure'
$env:AWS_DEFAULT_REGION = 'ap-south-1'
```

The IAM policy for Packer is documented by HashiCorp. In a lab, a role that can manage EC2 instances, AMIs, snapshots, key pairs and security groups is enough. Tighten it for production.

## Project layout

```
windows-golden-ami/
├── windows2022.pkr.hcl      # the template
├── variables.pkrvars.hcl    # your values (no secrets)
└── scripts/
    ├── bootstrap-winrm.ps1  # runs at first boot via user data
    ├── install-baseline.ps1 # agents, tools, settings
    └── harden.ps1           # security baseline
```

## The template (HCL)

```hcl
packer {
  required_plugins {
    amazon = {
      version = ">= 1.2.0"
      source  = "github.com/hashicorp/amazon"
    }
  }
}

variable "region"        { default = "ap-south-1" }
variable "instance_type" { default = "t3.large" }
variable "baseline"      { default = "2026-12" }

source "amazon-ebs" "win2022" {
  region        = var.region
  instance_type = var.instance_type
  ami_name      = "golden-win2022-${var.baseline}-{% raw %}{{timestamp}}{% endraw %}"

  # Always start from the newest Amazon Windows Server 2022 image
  source_ami_filter {
    filters = {
      name                = "Windows_Server-2022-English-Full-Base-*"
      root-device-type    = "ebs"
      virtualization-type = "hvm"
    }
    owners      = ["amazon"]
    most_recent = true
  }

  # WinRM over HTTPS, set up by the user data script
  communicator   = "winrm"
  winrm_username = "Administrator"
  winrm_use_ssl  = true
  winrm_insecure = true          # self-signed certificate, build only
  winrm_timeout  = "20m"
  user_data_file = "scripts/bootstrap-winrm.ps1"

  launch_block_device_mappings {
    device_name           = "/dev/sda1"
    volume_size           = 50
    volume_type           = "gp3"
    delete_on_termination = true
  }

  tags = {
    Name     = "golden-win2022-${var.baseline}"
    Baseline = var.baseline
    BuiltBy  = "packer"
  }
}

build {
  sources = ["source.amazon-ebs.win2022"]

  provisioner "powershell" {
    script = "scripts/install-baseline.ps1"
  }

  provisioner "windows-restart" {
    restart_timeout = "15m"
  }

  provisioner "powershell" {
    script = "scripts/harden.ps1"
  }

  # Prepare the image for reuse (EC2Launch v2 on Windows Server 2022)
  provisioner "powershell" {
    inline = [
      "& \"$Env:ProgramFiles\\Amazon\\EC2Launch\\ec2launch.exe\" reset --clean",
      "& \"$Env:ProgramFiles\\Amazon\\EC2Launch\\ec2launch.exe\" sysprep --shutdown --clean"
    ]
  }
}
```

Points worth understanding:

- **`source_ami_filter` with `most_recent`** means each build starts from the latest patched Amazon image, so your golden AMI is always current.
- **`{% raw %}{{timestamp}}{% endraw %}`** keeps the AMI name unique. AMI names must be unique within a region.
- **`windows-restart`** is the built-in provisioner that reboots and waits for WinRM to return. Use it after installs that need a restart.
- The **sysprep step comes last** because it shuts the instance down. The commands above follow the EC2Launch v2 approach in AWS and Packer documentation. Check the current Packer Windows and AWS docs for your Windows version, since agent behaviour changes between releases.

## The WinRM bootstrap script

Packer can't connect until WinRM is enabled, so a small script runs at first boot through **user data**. It must be wrapped in `<powershell>` tags:

```powershell
<powershell>
# scripts/bootstrap-winrm.ps1 - build-time only
$ErrorActionPreference = 'Stop'

# Self-signed certificate and HTTPS listener
$cert = New-SelfSignedCertificate -DnsName 'packer-build' -CertStoreLocation Cert:\LocalMachine\My
New-Item -Path WSMan:\LocalHost\Listener -Transport HTTPS -Address * `
    -CertificateThumbPrint $cert.Thumbprint -Force | Out-Null

winrm set winrm/config/service '@{AllowUnencrypted="false"}'
winrm set winrm/config/service/auth '@{Basic="true"}'

New-NetFirewallRule -DisplayName 'WinRM HTTPS (build)' -Direction Inbound `
    -Protocol TCP -LocalPort 5986 -Action Allow | Out-Null

Set-Service WinRM -StartupType Automatic
Restart-Service WinRM
</powershell>
```

This script exists only to let Packer in during the build. It is not part of your final image: the sysprep step resets the instance, and you should disable the WinRM Basic authentication and delete the temporary firewall rule in `harden.ps1` as a final cleanup. Packer reads the temporary Administrator password from AWS using a temporary key pair, so you never store a password in the template.

## Provisioner scripts

`install-baseline.ps1`, a safe, generic example with dummy placeholders:

```powershell
$ErrorActionPreference = 'Stop'

# Time zone and regional settings
Set-TimeZone -Id 'India Standard Time'

# Windows features your servers always need
Install-WindowsFeature -Name 'RSAT-AD-PowerShell', 'Telnet-Client' | Out-Null

# Install the standard agents from your internal artifact store
# (placeholder URL and file name, use your own)
$installer = "$env:TEMP\monitoring-agent.msi"
Invoke-WebRequest -Uri 'https://artifacts.contoso.local/agents/monitoring-agent.msi' -OutFile $installer
Start-Process msiexec.exe -ArgumentList "/i `"$installer`" /qn /norestart" -Wait
Remove-Item $installer

# Create the standard folders
New-Item -Path 'C:\Ops\Logs', 'C:\Ops\Scripts' -ItemType Directory -Force | Out-Null
```

`harden.ps1` applies your [hardening baseline](/learn/hardening-windows-server-baseline/) and removes the build-time WinRM rule. Keep it in version control so changes are reviewed.

Do **not** put passwords, keys or licence codes in these scripts. If an installer needs a secret, fetch it at boot from a secrets service, not at build time.

## Patching the image

Amazon's base AMI is patched monthly, so basing your build on `most_recent` already gives you recent updates. To apply the very latest updates during the build, add a provisioner that installs them (the community `windows-update` provisioner is widely used) followed by `windows-restart`. Run it before the sysprep step.

## Run the build

```powershell
packer init .                                   # download the amazon plugin
packer fmt .                                    # tidy formatting
packer validate -var-file=variables.pkrvars.hcl .
packer build   -var-file=variables.pkrvars.hcl .
```

Typical build time for a Windows AMI is 20 to 45 minutes. Packer prints the new AMI ID at the end.

If a build fails, run with `PACKER_LOG=1` for details, or use `packer build -on-error=ask .` to keep the temporary instance so you can look inside it. Remember to terminate it afterwards.

## Test before you trust it

An image that builds is not necessarily an image that works. After each build:

1. Launch a test instance from the new AMI.
2. Check: computer name changed, joins the domain, agents running, time zone correct, hardening settings in place, no leftover build files or WinRM rules.
3. Only then update the launch template or tag the AMI as `Approved`.

## Run it monthly from a pipeline

Treat the image like software. A simple monthly pipeline:

1. **Trigger**: schedule after Patch Tuesday (a Jenkins cron job or a GitHub Actions `schedule` workflow).
2. **Build**: `packer init`, `validate`, `build`.
3. **Test**: launch an instance from the new AMI and run the checks above.
4. **Publish**: tag the AMI `Approved`, and optionally copy or share it to other regions or accounts.
5. **Clean up**: deregister older AMIs and delete their snapshots, keeping the last three.

Run it on a build server or runner that uses an **IAM role** instead of stored keys. See [GitHub Actions first workflow](/learn/github-actions-first-workflow-powershell/) and [Jenkins fundamentals](/learn/jenkins-fundamentals-install-connect-git/) for the pipeline basics.

Then roll the new image out by launching replacement servers from it rather than patching old ones in place.

## Common problems

| Symptom | Likely cause |
|---|---|
| Timeout waiting for WinRM | Security group blocks port 5986, user data script failed, or `winrm_timeout` too short |
| `Access denied` over WinRM | Basic authentication not enabled in the bootstrap script |
| Build works but new servers all have the same name | Image was not generalised (sysprep step missing or failed) |
| AMI name already exists | Name is not unique: keep `{% raw %}{{timestamp}}{% endraw %}` in `ami_name` |
| Leftover instances and key pairs after failures | Failed builds with `-on-error=abort` or a killed Packer process: clean up in the console |
| Build is slow | Small instance type: use `t3.large` or bigger for builds, as the AMI doesn't inherit it |

## FAQ

**Packer or EC2 Image Builder?**
Both build AMIs. Packer is cloud-neutral (the same skills work for Azure and VMware images) and is simple to run from any pipeline. EC2 Image Builder is an AWS-managed service with built-in scheduling and testing. Pick the one your team will actually maintain.

**Should the AMI contain the application?**
Usually keep the AMI to the **baseline** (OS, agents, hardening) and deploy applications on top with your normal deployment tooling. Baking apps into the image makes every app release a new image.

**Where does the instance join the domain?**
At launch, not in the image. Domain join needs a unique computer name and credentials, so do it in user data or with Systems Manager when the server starts.

## What's next

You've completed the Cloud track. Next: prepare for interviews with [How to answer technical interview questions](/learn/how-to-answer-technical-interview-questions/), or review [Terraform basics](/learn/terraform-basics-infrastructure-as-code/) to launch servers from your new AMI as code.
