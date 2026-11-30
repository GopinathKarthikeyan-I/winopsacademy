---
title: "Ansible Tower / Automation Controller for Windows Admins: Projects, Inventories, Credentials and Job Templates"
description: "Run Windows playbooks from Ansible Tower (automation controller): connect a Git project, build a WinRM inventory, store credentials and launch job templates with surveys."
category: ansible
level: Advanced
order: 32
read_time: 20
practice: ansible
tags: [Ansible, Ansible Tower, Automation Controller, AWX, Windows Server, Advanced]
keywords: [ansible tower windows, automation controller job template, ansible tower survey, ansible tower git project, awx windows winrm inventory, ansible automation platform tutorial]
---

Running `ansible-playbook` from a shell works – until a whole team needs it. Who ran what? Where are the passwords? How does the service desk restart a service without SSH access to the control node? That's what **Ansible Tower** solves.

A quick note on names, because they confuse everyone:

| Name | What it is |
|---|---|
| **Ansible Tower** | The original Red Hat product name |
| **Automation controller** | Tower's current name, as part of **Red Hat Ansible Automation Platform (AAP)** |
| **AWX** | The free, open-source upstream project Tower/controller is built from – ideal for a home lab |

The screens and API below follow AAP 2.5 and later. Older Tower versions use the same building blocks with a slightly different menu.

## What Tower adds on top of Ansible

- **Role-based access** – operators can *run* a job without seeing the playbook or the passwords.
- **A credential store** – passwords and keys are encrypted and injected at run time.
- **Job templates and surveys** – a playbook becomes a button with a simple form.
- **Schedules** – patch every second Sunday without cron.
- **Audit trail** – every run, who started it, with which variables, and the full output.
- **An API** – so Jenkins, ServiceNow or a script can start jobs.

## The building blocks

{% include diagram.html name="tower-building-blocks" %}

| Object | Points to | Example |
|---|---|---|
| **Organization** | Groups everything below | `Windows Ops` |
| **Project** | Your Git repository of playbooks | `windows-automation` (branch `main`) |
| **Inventory** | Hosts and groups, with variables | `Windows Servers` |
| **Credential** | Secrets used to connect | `Windows admin (lab)` |
| **Execution environment** | The container image the job runs in | A supported EE with Windows support |
| **Job template** | Project + playbook + inventory + credential | `Restart a Windows service` |

## Step 1: prepare the Git repository

Tower reads playbooks straight from Git, so the repository layout matters. A layout that works well:

```text
windows-automation/
├── restart_service.yml            # playbooks at the top level (Tower lists these)
├── patch_windows.yml
├── roles/                         # your own roles
│   └── iis_baseline/
├── collections/
│   └── requirements.yml           # collections Tower installs before each run
├── inventories/                   # optional: inventory kept in Git
│   └── lab/
│       ├── hosts.yml
│       └── group_vars/
│           └── windows.yml
└── ansible.cfg                    # optional project settings
```

`collections/requirements.yml` – Tower installs these automatically when the project syncs:

```yaml
collections:
  - name: ansible.windows
  - name: community.windows
```

Rules that save you trouble:

- **No passwords in Git.** Secrets go into Tower credentials (Step 6), never into `group_vars`.
- Keep playbooks at the top level (or in one folder) – Tower only offers `.yml` files it finds in the project.
- Use a protected `main` branch for production and a separate branch for testing ([how](/learn/git-pull-requests-protect-main/)).

## Step 2: give Tower read access to Git

For a **private** repository, Tower needs a read-only way in. Pick one:

**Option A – SSH deploy key (recommended)**

Create a key pair just for Tower, on any machine:

```bash
ssh-keygen -t ed25519 -C "tower-read-only" -f tower_deploy_key -N ""
```

Then:

1. In GitHub: repository → **Settings → Deploy keys → Add deploy key**, paste the contents of `tower_deploy_key.pub`, and leave **Allow write access** unticked.
2. In Tower: **Automation Execution → Infrastructure → Credentials → Create credential**, type **Source Control**, and paste the contents of the private key file `tower_deploy_key`. Then delete the key files from your machine.
3. Use the SSH URL of the repo: `git@github.com:your-org/windows-automation.git`.

**Option B – HTTPS with a token**

1. In GitHub: **Settings → Developer settings → Fine-grained tokens**, give it **read-only Contents** access to this one repository.
2. In Tower, create a **Source Control** credential with your GitHub user name and the token as the password.
3. Use the HTTPS URL: `https://github.com/your-org/windows-automation.git`.

## Step 3: create the Project

1. **Automation Execution → Projects → Create project**.
2. Fill in:

| Field | Value |
|---|---|
| Name | `windows-automation` |
| Organization | `Windows Ops` |
| Execution environment | A supported EE with Windows support (or leave the default) |
| Source control type | **Git** |
| Source control URL | the SSH or HTTPS URL from Step 2 |
| Source control branch | `main` |
| Source control credential | the credential from Step 2 |
| Options | ✅ **Update revision on launch** · ✅ **Clean** |

3. Save. Tower syncs the project – the status turns **Successful** and the **Revision** shows the latest commit ID. If it fails, open the sync job: the log shows the exact Git error.

**Update revision on launch** means every job pulls the latest commit first, so a merged change is used on the next run – no manual sync.

## Step 4: prepare the Windows servers for WinRM

Ansible connects to Windows over WinRM (or SSH – see the tip below). On each server, or better through a GPO, an HTTPS listener and a firewall rule are needed. For a lab, in an elevated PowerShell:

```powershell
# Use a certificate issued to the server's FQDN (from your internal CA in production)
$cert = New-SelfSignedCertificate -DnsName "SRV01.contoso.local" -CertStoreLocation Cert:\LocalMachine\My
New-Item -Path WSMan:\localhost\Listener -Transport HTTPS -Address * -CertificateThumbPrint $cert.Thumbprint -Force
New-NetFirewallRule -DisplayName "WinRM HTTPS" -Direction Inbound -Protocol TCP -LocalPort 5986 -Action Allow
winrm enumerate winrm/config/Listener     # check the HTTPS listener exists
```

> Self-signed certificates are for labs only. In production, issue the certificate from your internal CA and let the EE trust that CA.

The service account Tower uses must be allowed to connect: a local administrator, or a member of **Remote Management Users** plus the rights the playbook needs.

**Tip – SSH instead of WinRM:** if your servers run OpenSSH (as in the [Ansible from Jenkins guide](/learn/ansible-windows-servers-from-jenkins/)), use `ansible_connection: ssh` and `ansible_shell_type: powershell` instead of the WinRM variables below.

## Step 5: create the inventory

**Automation Execution → Infrastructure → Inventories → Create inventory**, name it `Windows Servers`. Then add the hosts in one of two ways.

**Option A – type them in:** add a group `windows`, a child group `web`, and hosts `SRV01.contoso.local`, `SRV02.contoso.local`. Put the connection settings in the **variables of the `windows` group**:

```yaml
ansible_connection: winrm
ansible_port: 5986
ansible_winrm_scheme: https
ansible_winrm_transport: ntlm          # simplest start; kerberos needs extra setup in the EE
ansible_winrm_server_cert_validation: validate
```

**Option B – keep the inventory in Git (recommended):** add an **inventory source** of type **Sourced from a Project**, choose the `windows-automation` project and the file `inventories/lab/hosts.yml`, and tick **Overwrite** and **Update on launch**. The same files then work for command-line Ansible and for Tower:

```yaml
# inventories/lab/hosts.yml
windows:
  children:
    web:
      hosts:
        SRV01.contoso.local:
        SRV02.contoso.local:
```

```yaml
# inventories/lab/group_vars/windows.yml  (no passwords here)
ansible_connection: winrm
ansible_port: 5986
ansible_winrm_scheme: https
ansible_winrm_transport: ntlm
ansible_winrm_server_cert_validation: validate
```

## Step 6: store the credential and test the connection

**Automation Execution → Infrastructure → Credentials → Create credential**, type **Machine**:

- Username: `CONTOSO\svc-ansible` (a dedicated service account, not a personal one)
- Password: entered once, stored encrypted

Users who *use* the credential never see the password. Give the service account only the rights the playbooks need. With NTLM, Ansible accepts `CONTOSO\svc-ansible` or `svc-ansible@contoso.local`.

**Test before you build anything else:** open the inventory → **Hosts** → select the hosts → **Run command**, module `ansible.windows.win_ping`, credential `Windows admin (lab)`. Every host should return `pong`. If not, fix that first – see *Common errors* below.

## Step 7: build a job template with a survey

A simple playbook in your repo, `restart_service.yml`:

{% raw %}
```yaml
- name: Restart a Windows service
  hosts: "{{ target_hosts }}"
  gather_facts: false
  tasks:
    - name: Restart the service
      ansible.windows.win_service:
        name: "{{ service_name }}"
        state: restarted

    - name: Confirm it is running
      ansible.windows.win_service_info:
        name: "{{ service_name }}"
      register: svc

    - name: Show the state
      ansible.builtin.debug:
        msg: "{{ inventory_hostname }}: {{ svc.services[0].state }}"
```
{% endraw %}

Now go to **Automation Execution → Templates → Create template → Create job template**:

| Field | Value |
|---|---|
| Name | `Restart a Windows service` |
| Inventory | `Windows Servers` |
| Project | `windows-automation` |
| Playbook | `restart_service.yml` |
| Credentials | `Windows admin (lab)` |
| Verbosity | 0 (Normal) |

Save, open the **Survey** tab and add two questions:

| Question | Variable | Type | Default |
|---|---|---|---|
| Which servers? | `target_hosts` | Text | `web` |
| Which service? | `service_name` | Multiple choice: `Spooler`, `W3SVC`, `WinRM` | `Spooler` |

Turn the survey **on**. Survey answers are passed to the playbook as extra variables. A multiple-choice list stops typos – and stops someone restarting a service you didn't intend.

## Step 8: launch, read, re-run

1. Click **Launch**, answer the survey, confirm.
2. Watch the live output. The summary shows **ok / changed / failed / unreachable** per host.
3. If one host failed, use **Relaunch → on failed hosts** after fixing the cause.

Everything is recorded under **Jobs**: who launched it, when, the commit used, the variables and the full log.

## Step 9: let the right people run it

Create a **team** (for example `Service Desk`) and give it **Execute** on this job template only. They see a button and a form – not the playbook, the inventory variables or the password.

Add a **schedule** for routine jobs, and **notifications** (email, Teams, Slack) for failures.

## Common errors

| Error | Usually means |
|---|---|
| Project sync fails: `Permission denied (publickey)` | Deploy key not added to the repo, or the wrong credential on the project |
| Project sync fails: `Repository not found` | Wrong URL, or the token can't see this repository |
| Playbook missing from the template list | The file isn't committed/pushed, or the project hasn't synced since |
| `winrm or requests is not installed` | The execution environment lacks Windows support – use a supported EE or build one with `pywinrm` |
| `kerberos: the specified credentials were rejected` | Wrong account format (`user@CONTOSO.LOCAL` vs `CONTOSO\user`), clock skew or DNS |
| `ssl: certificate verify failed` | The server's WinRM certificate isn't trusted by the EE |
| `ntlm: ... 401 Unauthorized` | Wrong password or account name format, or the account isn't allowed to use WinRM |
| Hosts "unreachable" | Firewall on 5986, WinRM listener missing, or wrong host name |

## Practise without a licence

Tower/AAP needs a Red Hat subscription (developer subscriptions are available). For a free lab, install **AWX** with the AWX Operator on a small Kubernetes cluster such as k3s or minikube – the objects and steps in this guide are the same.

## What's next

Next: [Git → Jenkins → Ansible Tower: an end-to-end pipeline](/learn/git-jenkins-ansible-tower-pipeline/).
