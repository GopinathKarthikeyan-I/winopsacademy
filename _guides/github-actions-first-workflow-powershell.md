---
title: "GitHub Actions: Your First Workflow to Lint and Test PowerShell"
description: "Create a GitHub Actions workflow that runs PSScriptAnalyzer and Pester on every pull request – YAML structure, triggers, jobs, steps and reading the results."
category: cicd-devops
level: Beginner
order: 2
read_time: 10
practice: gha
tags: [GitHub Actions, CI/CD, PowerShell, Pester, Beginner]
keywords: [github actions powershell, github actions tutorial beginners, psscriptanalyzer github actions, pester github actions, github workflow yaml example]
---

GitHub Actions runs pipelines directly inside GitHub – no separate server to install. In this guide you'll add a workflow to your `winops-lab` repo (from the [Git guide](/learn/git-for-windows-admins-first-automation-repo/)) that checks every PowerShell script on every pull request.

## The building blocks

| Term | Meaning |
|---|---|
| **Workflow** | A YAML file in `.github/workflows/` |
| **Trigger (`on`)** | What starts it: push, pull request, schedule, manual button |
| **Job** | A set of steps that runs on one machine (a **runner**) |
| **Runner** | The machine: GitHub-hosted (`windows-latest`, `ubuntu-latest`) or your own (self-hosted) |
| **Step** | One command (`run:`) or a ready-made action (`uses:`) |

## Your first workflow

Create `.github/workflows/powershell-ci.yml`:

{% raw %}
```yaml
name: PowerShell CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  workflow_dispatch:        # adds a "Run workflow" button

jobs:
  lint-and-test:
    runs-on: windows-latest
    steps:
      - name: Check out the repo
        uses: actions/checkout@v4

      - name: Install PSScriptAnalyzer and Pester
        shell: pwsh
        run: |
          Set-PSRepository PSGallery -InstallationPolicy Trusted
          Install-Module PSScriptAnalyzer, Pester -Scope CurrentUser -Force

      - name: Lint scripts
        shell: pwsh
        run: |
          $issues = Invoke-ScriptAnalyzer -Path ./scripts -Recurse -Severity Warning, Error
          $issues | Format-Table -AutoSize
          if ($issues) { throw "$($issues.Count) analyzer issue(s) found" }

      - name: Run Pester tests
        shell: pwsh
        run: |
          if (Test-Path ./tests) {
            $result = Invoke-Pester -Path ./tests -PassThru
            if ($result.FailedCount -gt 0) { throw "$($result.FailedCount) test(s) failed" }
          } else {
            Write-Host 'No tests folder yet'
          }
```
{% endraw %}

Commit it on a branch, push, and open a pull request.

## Watch it run

- The PR shows a yellow dot, then a green tick or red cross next to the check.
- Click **Details** (or the repo's **Actions** tab) to see each step's log.
- A failing step stops the job and marks the check red.

Now add the check as **required** in your branch protection rule ([see the PR guide](/learn/git-pull-requests-protect-main/)) – broken scripts can no longer merge.

## Useful additions

Run on a schedule (e.g. a nightly report):

```yaml
on:
  schedule:
    - cron: '30 1 * * *'     # 01:30 UTC every day
```

Test on Windows PowerShell 5.1 as well as PowerShell 7 with a matrix:

{% raw %}
```yaml
jobs:
  test:
    runs-on: windows-latest
    strategy:
      matrix:
        shell: [pwsh, powershell]
    steps:
      - uses: actions/checkout@v4
      - name: Show version
        shell: ${{ matrix.shell }}
        run: $PSVersionTable.PSVersion
```
{% endraw %}

Save a report as a downloadable artifact:

{% raw %}
```yaml
      - name: Upload report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: analyzer-report
          path: reports/
```
{% endraw %}

## Secrets

Repository **Settings → Secrets and variables → Actions → New repository secret**. Use them as {% raw %}`${{ secrets.NAME }}`{% endraw %} and pass them to scripts as environment variables. GitHub masks them in logs. Never echo them.

## GitHub-hosted runners can't reach your servers

Hosted runners run in GitHub's cloud – perfect for linting and tests, but they can't reach servers inside your network. For deployments, use a **self-hosted runner** inside your network – see [self-hosted runners for Windows automation](/learn/github-actions-self-hosted-runner-windows/).

## What's next

Next: [Self-hosted runners for Windows automation](/learn/github-actions-self-hosted-runner-windows/).
