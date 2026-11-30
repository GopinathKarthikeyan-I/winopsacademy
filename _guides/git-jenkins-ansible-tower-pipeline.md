---
title: "Git → Jenkins → Ansible Tower: An End-to-End Automation Pipeline"
description: "Connect Git, Jenkins and Ansible Tower (automation controller): lint on every change, launch a job template through the API, wait for the result and report it."
category: ansible
level: Advanced
order: 33
read_time: 17
practice: rw-ansible
tags: [Ansible Tower, Automation Controller, Jenkins, Git, CI/CD, Advanced]
keywords: [jenkins ansible tower integration, launch ansible tower job template api, automation controller api jenkins, git jenkins ansible pipeline, ansible tower rest api launch]
---

In the [Git → Jenkins → Ansible series](/learn/ansible-windows-servers-from-jenkins/) Jenkins ran `ansible-playbook` itself. In many companies, though, Ansible runs in **Tower (automation controller)** – the credentials, inventories and audit trail live there. This guide connects the three so that:

1. you push a change to Git,
2. Jenkins checks it and asks Tower to run the matching job template,
3. Tower runs it against the servers, and
4. Jenkins waits for the result and shows pass or fail.

{% include diagram.html name="git-jenkins-tower" %}

## Who does what

| Tool | Responsibility |
|---|---|
| **Git** | The single source of truth for playbooks, roles and inventories |
| **Jenkins** | Checks every change (lint, syntax, tests) and orchestrates the release |
| **Tower** | Holds the credentials and inventories, runs the playbook, keeps the audit log |

The big win: **Jenkins never holds the server passwords**. It only holds a Tower token that can launch specific job templates.

## Step 1: prepare Tower

1. Make sure the job template from the [previous guide](/learn/ansible-tower-automation-controller-windows/) exists and its project has **Update revision on launch** ticked, so Tower always uses the latest commit.
2. On the job template, tick **Prompt on launch** for **Variables** (or use a survey) so Jenkins can pass values.
3. Create a dedicated user, for example `jenkins-bot`, and give it **Execute** on that job template only.
4. Sign in as that user and create an **API token** (in AAP 2.5+, tokens are managed by the platform gateway; under your user, open **API tokens → Create token**, scope **Write**).
5. Note the **job template ID** (it's in the URL when you open the template).

## Step 2: store the token in Jenkins

**Manage Jenkins → Credentials → Global → Add credentials**:

- Kind: **Secret text**
- Secret: the Tower token
- ID: `tower-token`

## Step 3: understand the API calls

AAP 2.5 and later serve the controller API through the platform gateway at `/api/controller/v2/`. Older Tower and AAP 2.4 use `/api/v2/`.

```bash
# Launch job template 42 with extra variables
curl -s -X POST "https://aap.contoso.local/api/controller/v2/job_templates/42/launch/" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"extra_vars": {"target_hosts": "web", "service_name": "Spooler"}}'
# → returns JSON with "job": 1234

# Check the job's status: pending, waiting, running, successful, failed, error, canceled
curl -s -H "Authorization: Bearer $TOKEN" "https://aap.contoso.local/api/controller/v2/jobs/1234/"

# Get the plain-text output
curl -s -H "Authorization: Bearer $TOKEN" "https://aap.contoso.local/api/controller/v2/jobs/1234/stdout/?format=txt"
```

## Step 4: the Jenkinsfile

This pipeline lints the playbooks on every change, and on `main` launches the job template, waits for it and prints Tower's output in the Jenkins log. It runs on a Linux agent with `curl`, `jq` and `ansible-lint`.

{% raw %}
```groovy
pipeline {
  agent { label 'linux' }
  options { timestamps(); timeout(time: 60, unit: 'MINUTES') }
  parameters {
    choice(name: 'SERVICE', choices: ['Spooler', 'W3SVC', 'WinRM'], description: 'Service to restart')
    string(name: 'TARGET', defaultValue: 'web', description: 'Inventory group or host')
  }
  environment {
    TOWER = 'https://aap.contoso.local'
    API   = '/api/controller/v2'     // use /api/v2 for Tower / AAP 2.4 and earlier
    JT_ID = '42'
  }
  stages {
    stage('Lint') {
      steps { sh 'ansible-lint restart_service.yml' }
    }
    stage('Launch in Tower') {
      when { branch 'main' }
      steps {
        withCredentials([string(credentialsId: 'tower-token', variable: 'TOKEN')]) {
          script {
            def body = groovy.json.JsonOutput.toJson([extra_vars: [target_hosts: params.TARGET, service_name: params.SERVICE]])
            writeFile file: 'launch.json', text: body
            def jobId = sh(returnStdout: true, script: '''
              curl -sf -X POST "$TOWER$API/job_templates/$JT_ID/launch/" \
                -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
                -d @launch.json | jq -r .job
            ''').trim()
            echo "Tower job ${jobId} started – see Jobs in Tower for live output"
            env.JOB_ID = jobId
          }
        }
      }
    }
    stage('Wait for result') {
      when { branch 'main' }
      steps {
        withCredentials([string(credentialsId: 'tower-token', variable: 'TOKEN')]) {
          sh '''
            while true; do
              STATUS=$(curl -sf -H "Authorization: Bearer $TOKEN" "$TOWER$API/jobs/$JOB_ID/" | jq -r .status)
              echo "Status: $STATUS"
              case "$STATUS" in
                successful) break ;;
                failed|error|canceled) FAILED=1; break ;;
              esac
              sleep 15
            done
            curl -sf -H "Authorization: Bearer $TOKEN" "$TOWER$API/jobs/$JOB_ID/stdout/?format=txt" > tower-output.txt || true
            cat tower-output.txt
            [ -z "$FAILED" ]
          '''
        }
      }
    }
  }
  post {
    always { archiveArtifacts artifacts: 'tower-output.txt', allowEmptyArchive: true }
  }
}
```
{% endraw %}

Why it's written this way:

- The token only ever appears inside `withCredentials`, so Jenkins masks it in the log.
- The JSON body is built by Groovy and written to a file, so quotes in parameters can't break the command.
- `curl -f` makes HTTP errors fail the step instead of continuing silently.
- The pipeline fails if Tower reports `failed`, `error` or `canceled` – so a red Jenkins build always means a real problem.

## Step 5: connect Git to Jenkins

Keep the `Jenkinsfile` at the root of the same repository as the playbooks:

```text
windows-automation/
├── Jenkinsfile
├── restart_service.yml
├── collections/requirements.yml
└── inventories/...
```

**1. Give Jenkins read access to the repo.** In Jenkins: **Manage Jenkins → Credentials → Global → Add credentials**, kind **Username with password** (GitHub user name + a fine-grained token with read-only *Contents*, plus *Commit statuses* if you want build results on pull requests), ID `github-read`.

**2. Create a Multibranch Pipeline.** **New Item → Multibranch Pipeline** → name `windows-automation` → **Branch Sources → Add source → GitHub** (or **Git**):

| Field | Value |
|---|---|
| Credentials | `github-read` |
| Repository URL | `https://github.com/your-org/windows-automation.git` |
| Behaviours | Discover branches · Discover pull requests from origin |
| Build configuration | by Jenkinsfile, script path `Jenkinsfile` |

Save – Jenkins scans the repository and creates a job for `main` and for each open pull request.

**3. Add a webhook so builds start immediately.** In GitHub: repository → **Settings → Webhooks → Add webhook**:

| Field | Value |
|---|---|
| Payload URL | `https://jenkins.contoso.local/github-webhook/` |
| Content type | `application/json` |
| Events | Pushes and Pull requests |

GitHub must be able to reach that URL. If Jenkins is only on your internal network, use **Scan Multibranch Pipeline Triggers → Periodically (every 2–5 minutes)** instead of a webhook.

**4. Protect `main`.** Require a pull request, one approval and a passing Jenkins check before merging ([how](/learn/git-pull-requests-protect-main/)). Now:

- a **pull request** runs **Lint** only, and its result shows on the PR;
- a **merge to `main`** runs **Lint**, then launches the Tower job and waits for it.

## Step 6: test the whole chain

1. Create a branch, change the playbook (for example add a task), push and open a pull request – Jenkins should run **Lint** and report on the PR.
2. Merge it. Jenkins builds `main`, launches the Tower job and prints its status every 15 seconds.
3. In Tower, open **Jobs**: the new job shows the `jenkins-bot` user, your variables and the **commit ID** that was merged.
4. Break something on purpose (for example a wrong service name) and confirm the Jenkins build turns red.

## Alternatives worth knowing

| Option | When to use |
|---|---|
| `awx` CLI (from the `awxkit` package) | Shorter commands, e.g. `awx job_templates launch 42 --monitor` |
| `ansible.controller` / `awx.awx` collection | Manage Tower objects (projects, templates) as code from a playbook |
| Tower's own **webhook** on the job template | GitHub/GitLab can start a job template directly – no Jenkins – if you don't need Jenkins' checks |
| **Workflow job templates** | Chain several job templates in Tower (pre-checks → change → post-checks) with approval nodes |

## Common errors

| Error | Usually means |
|---|---|
| `401 Unauthorized` | Wrong or expired token |
| `403 Forbidden` | The bot user lacks **Execute** on the template |
| `404 Not Found` on `/api/v2/...` | AAP 2.5+ – use `/api/controller/v2/` |
| `400` with "variables not allowed" | Enable **Prompt on launch** for Variables, or use survey variable names |
| Job ran an old playbook | The project isn't set to update on launch |
| `SSL certificate problem` | Jenkins doesn't trust Tower's certificate – add your CA to the agent; don't use `curl -k` in production |

## What's next

You've connected all four tools. Revisit [rolling patching with Ansible](/learn/ansible-windows-patching-win-updates-rolling/) and turn it into a Tower workflow with an approval step.
