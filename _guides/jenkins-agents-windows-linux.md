---
title: "Jenkins Agents: Run Builds on Windows and Linux Machines"
description: "Why builds shouldn't run on the Jenkins controller, how to add a Linux agent over SSH and a Windows agent as a service, and how to target them with labels."
category: jenkins
level: Intermediate
order: 21
read_time: 11
practice: jenkins
tags: [Jenkins, Agents, Windows, Linux, Intermediate]
keywords: [jenkins add windows agent, jenkins ssh agent linux, jenkins agent labels, jenkins built-in node executors 0, inbound agent websocket]
---

In the beginner guides, Jenkins ran everything on its own server (the **controller**). That's fine for a lab. In real use, builds run on **agents** – separate machines that do the work while the controller only schedules and stores results.

## Why use agents

- **Security** – a build can run any command. On the controller it could read every stored credential and job config.
- **The right tools** – Windows tasks (PowerShell 5.1 modules, RSAT, .NET builds) need a Windows agent; Ansible needs Linux.
- **Capacity and network reach** – put an agent close to the servers it manages, e.g. one per data centre or cloud region.

Once you have agents, set the controller's **Number of executors** to `0` (**Manage Jenkins → Nodes → Built-In Node → Configure**) so nothing runs there.

{% include diagram.html name="jenkins-agents" %}

## Labels

Each agent gets one or more **labels** such as `linux`, `ansible`, `windows`, `dc-east`. Pipelines ask for labels, not machine names:

```groovy
pipeline {
    agent { label 'linux && ansible' }
    stages {
        stage('Run playbook') { steps { sh 'ansible --version' } }
    }
}
```

Different stages can use different agents:

```groovy
pipeline {
    agent none
    stages {
        stage('Lint') {
            agent { label 'windows' }
            steps { powershell 'Invoke-ScriptAnalyzer -Path scripts -Recurse' }
        }
        stage('Deploy') {
            agent { label 'linux && ansible' }
            steps { sh 'cd ansible && ansible-playbook site.yml' }
        }
    }
}
```

## Add a Linux agent over SSH

On the agent machine:

```bash
sudo apt install -y openjdk-21-jre      # same Java major version as the controller
sudo adduser --disabled-password jenkins
sudo -u jenkins mkdir -p /home/jenkins/agent
```

Add the controller's public key (from a dedicated key pair) to `/home/jenkins/.ssh/authorized_keys`.

In Jenkins:

1. Install the **SSH Build Agents** plugin if needed.
2. **Manage Jenkins → Nodes → New Node** → *Permanent Agent*.
3. Remote root directory `/home/jenkins/agent`, labels `linux ansible`.
4. Launch method **Launch agents via SSH**, host, and an *SSH Username with private key* credential.
5. **Host Key Verification Strategy**: *Known hosts file* or *Manually trusted* – avoid "Non verifying" outside a lab.

## Add a Windows agent

Windows agents usually connect **to** the controller (an *inbound* agent):

1. **New Node** → *Permanent Agent*, remote root `D:\JenkinsAgent`, labels `windows`.
2. Launch method **Launch agent by connecting it to the controller**. Tick **Use WebSocket** to need only the normal HTTPS port.
3. Save – Jenkins shows a command with `agent.jar`, the controller URL and a **secret**.
4. On the Windows server, install Java 21, download `agent.jar` from the URL shown, and test the command in a PowerShell window.
5. Run it permanently as a **Windows service** under a dedicated service account (tools like WinSW wrap `agent.jar` as a service), so it survives reboots and logoffs.

Treat the agent secret like a password – anyone with it can connect as that agent.

## Use the right step on each OS

| Step | Runs on |
|---|---|
| `sh '...'` | Linux / macOS agents |
| `bat '...'` | Windows (cmd) |
| `powershell '...'` | Windows PowerShell 5.1 |
| `pwsh '...'` | PowerShell 7 (any OS) |

## Keep agents healthy

- Patch agents like any server – they hold credentials during builds.
- Clean workspaces: add `cleanWs()` in `post { always { } }` (Workspace Cleanup plugin) or use `options { skipDefaultCheckout() }` where suitable.
- Watch disk space – a full agent disk is a classic cause of mysterious build failures.

## FAQ

**Why does my job wait with "There are no nodes with the label…"?**
No online agent has that label combination. Check spelling, agent status, and whether all its executors are busy.

## What's next

Next: [Jenkins shared libraries and approval gates](/learn/jenkins-shared-libraries-approvals/).
