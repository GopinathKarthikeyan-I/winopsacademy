---
title: "AWS AMIs Explained: Create, Copy, Share and Clean Up Windows Server Images"
description: "What an AWS AMI is, how it relates to EBS snapshots, and how to create, copy, share, update and clean up Windows Server AMIs with the console and PowerShell."
category: cloud
level: Intermediate
order: 7
read_time: 11
practice: aws-core
tags: [AWS, AMI, EC2, Windows Server, Cloud, Intermediate]
keywords: [what is an aws ami, create ami from windows ec2 instance, copy ami to another region, share ami with another aws account, deregister ami delete snapshot]
---

Every EC2 instance starts from an **AMI** (Amazon Machine Image). When you launched your first instance in the [Windows EC2 guide](/learn/aws-launch-windows-ec2-instance/), you picked an AMI from Amazon. This guide explains what an AMI really is, and how to make your own so every new server starts configured the way you want.

## What an AMI contains

An AMI is a template made of three things:

| Part | What it is |
|---|---|
| **EBS snapshot(s)** | A copy of the root volume (C:) and any data volumes |
| **Launch permissions** | Who may use it: just your account, specific accounts, or everyone |
| **Block device mapping** | Which volumes attach to a new instance, and their sizes and types |

Key points:

- An AMI belongs to **one region**. To use it elsewhere you **copy** it.
- The AMI itself is free. You pay for the **snapshots** behind it (billed per GB stored).
- Launching from an AMI always creates a **new** instance with a new ID, name, IP address and (for Windows) a new computer name and admin password.

## Types of AMIs

| Type | Example | Use |
|---|---|---|
| **Amazon-provided** | *Windows Server 2022 Base* | Clean starting point, patched regularly by AWS |
| **AWS Marketplace** | Vendor images | Licensed software pre-installed |
| **Your own (custom)** | *golden-win2022-2026-12* | Your baseline: agents, hardening, tools |

Amazon updates its Windows AMIs every month with the latest patches. They are published under public Systems Manager parameters, so scripts can always find the newest one:

```powershell
# Requires: Install-Module AWS.Tools.SimpleSystemsManagement -Scope CurrentUser
$param = '/aws/service/ami-windows-latest/Windows_Server-2022-English-Full-Base'
(Get-SSMParameterValue -Name $param).Parameters[0].Value
```

## Why build a custom ("golden") AMI

Installing the same agents and settings by hand on every new server is slow and error-prone. A golden AMI gives you:

- **Speed**: a server is ready in minutes, not hours.
- **Consistency**: every server starts identical – same agents, same baseline.
- **Patched by design**: you rebuild the image every month and replace servers instead of patching them in place.

What usually goes into a baseline: the latest Windows updates, your monitoring and security agents, the hardening baseline, time zone and regional settings, and standard tools. Do **not** bake in secrets, passwords or keys.

## Create an AMI from a running instance

1. Prepare the instance: install and test your baseline.
2. In the EC2 console select the instance → **Actions → Image and templates → Create image**.
3. Name it clearly, for example `golden-win2022-2026-12`, and add a description.
4. **No reboot**: leave this *unticked* for a safer image. With the default, AWS reboots the instance first so the file system is consistent. Ticking *No reboot* avoids downtime, but the image may be inconsistent.
5. Click **Create image**. Watch **EC2 → AMIs** until the status changes from *pending* to *available*.

Using PowerShell:

```powershell
# AWS.Tools.EC2 module
$name = 'golden-win2022-' + (Get-Date -Format 'yyyy-MM')
$amiId = New-EC2Image -InstanceId i-0123456789abcdef0 -Name $name -Description 'Win 2022 baseline'
New-EC2Tag -Resource $amiId -Tag @{ Key = 'Name'; Value = $name }, @{ Key = 'Baseline'; Value = '2026-12' }
```

(The instance ID is a placeholder. Use your own.)

### A note on Sysprep and generalisation

The console's *Create image* captures the instance as it is, including its computer name and local state. This is fine for backups and quick copies. For a **reusable golden image** you want a generalised image, so each new server gets its own name, SID-related settings and password. On current Windows Server AMIs, the **EC2Launch v2** agent handles this: running its sysprep action just before shutdown prepares the image. Automation tools such as Packer do this for you ([next guide](/learn/build-custom-windows-ami-packer/)). Don't run plain Sysprep by hand on a production server.

## Launch from your AMI

```powershell
New-EC2Instance -ImageId ami-0123456789abcdef0 -InstanceType t3.medium `
    -KeyName lab-key -SecurityGroupId sg-0123456789abcdef0 -MinCount 1 -MaxCount 1
```

The AMI ID, key name and security group ID are placeholders.

## Copy an AMI to another region

```powershell
Copy-EC2Image -SourceImageId ami-0123456789abcdef0 -SourceRegion ap-south-1 `
    -Region ap-southeast-1 -Name 'golden-win2022-2026-12'
```

Useful for disaster recovery and for running the same baseline in several regions. If the snapshots are encrypted, the copy can be re-encrypted with a key from the destination region.

## Share an AMI with another account

Add the other account's ID as a launch permission:

```powershell
Edit-EC2ImageAttribute -ImageId ami-0123456789abcdef0 -Attribute launchPermission `
    -OperationType add -UserId 111122223333
```

Rules to remember:

- Share with specific accounts, **never make a company AMI public**.
- If the snapshot is encrypted with a customer-managed KMS key, also share that key with the other account.
- The other account pays for any copy it makes.

## Keep AMIs and snapshots under control

Old AMIs pile up quickly. Each one keeps snapshots that cost money.

1. **Name and tag** every AMI (`Baseline`, `Owner`, `Date`).
2. Keep only the last few versions, for example the latest 3.
3. To delete an AMI properly: **Deregister** the AMI first, then delete its **snapshots**. Deregistering alone leaves the snapshots behind, and they keep billing.

```powershell
Unregister-EC2Image -ImageId ami-0123456789abcdef0
Remove-EC2Snapshot -SnapshotId snap-0123456789abcdef0 -Force
```

Never delete a snapshot that belongs to an AMI still in use. Check that no launch template or Auto Scaling group points to the AMI first.

## Common mistakes

- Baking **secrets or passwords** into the image. Fetch them at boot from a secrets service instead.
- Forgetting the AMI is **regional** and then failing to launch in another region.
- Never rebuilding the image, so new servers launch with months of missing patches.
- Deleting the AMI but leaving the snapshots.

## FAQ

**Is an AMI the same as a backup?**
No. It is a template for launching similar servers. Use proper backups for data. See [Cloud storage and backup](/learn/cloud-storage-backup-windows-servers/).

**How long does creating an AMI take?**
Usually several minutes, depending on volume size and how much data changed.

**Can I edit an AMI?**
No, AMIs are immutable. Launch an instance from it, change it, and create a new AMI.

## What's next

Next: [Build custom Windows AMIs with Packer](/learn/build-custom-windows-ami-packer/).
