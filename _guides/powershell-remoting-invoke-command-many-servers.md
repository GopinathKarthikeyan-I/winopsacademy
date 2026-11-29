---
title: "PowerShell Remoting: Run Commands on Many Servers with Invoke-Command"
description: "PowerShell remoting: enable WinRM, use Enter-PSSession and Invoke-Command on many servers, pass variables, throttle jobs and handle credentials."
category: powershell
level: Intermediate
order: 6
read_time: 11
practice: ps-remote
tags: [PowerShell, Remoting, WinRM, Automation, Intermediate]
keywords: [invoke-command multiple computers, enter-pssession, enable-psremoting, powershell remoting using variable, winrm troubleshooting]
---

Logging in to servers one by one with RDP doesn't scale. PowerShell remoting lets you run the same command on one server or two hundred – in parallel – and get the results back as objects on your own machine.

## How it works

Remoting uses **WinRM** (Windows Remote Management) on TCP **5985** (HTTP, traffic still encrypted with Kerberos in a domain) or **5986** (HTTPS). It's enabled by default on Windows Server 2012 and later. In a domain, Kerberos handles authentication with your current account.

Check or enable it on a server:

```powershell
Test-WSMan SRV01                 # from your machine – does WinRM answer?
Enable-PSRemoting -Force         # on the server, as admin, if needed
```

{% include diagram.html name="ps-remoting" %}

## Interactive: Enter-PSSession

Like SSH for Windows – one server, interactive:

```powershell
Enter-PSSession -ComputerName SRV01
[SRV01]: PS C:\> Get-Service W3SVC
[SRV01]: PS C:\> Exit-PSSession
```

## One-to-many: Invoke-Command

```powershell
$servers = Get-Content C:\Temp\servers.txt

Invoke-Command -ComputerName $servers -ScriptBlock {
    Get-CimInstance Win32_OperatingSystem |
        Select-Object @{n='UptimeDays';e={[math]::Round(((Get-Date) - $_.LastBootUpTime).TotalDays,1)}}
} | Select-Object PSComputerName, UptimeDays | Sort-Object UptimeDays -Descending
```

PowerShell runs on up to **32 servers at a time** by default (`-ThrottleLimit` changes that) and adds a `PSComputerName` property so you know which result came from where.

## Passing local values: $using:

The script block runs on the remote server, so your local variables don't exist there. Use `$using:`:

```powershell
$serviceName = 'Spooler'
Invoke-Command -ComputerName $servers -ScriptBlock {
    Get-Service -Name $using:serviceName
}
```

Or pass arguments:

```powershell
Invoke-Command -ComputerName $servers -ScriptBlock { param($n) Get-Service $n } -ArgumentList 'Spooler'
```

## Run a local script file remotely

```powershell
Invoke-Command -ComputerName $servers -FilePath C:\Scripts\Get-DiskReport.ps1
```

The script is copied over the session – no need to put it on each server.

## Sessions for several commands

Opening a connection takes time. Reuse it:

```powershell
$sessions = New-PSSession -ComputerName $servers
Invoke-Command -Session $sessions -ScriptBlock { Get-HotFix | Select-Object -Last 1 }
Invoke-Command -Session $sessions -ScriptBlock { Get-Service W3SVC }
Remove-PSSession $sessions
```

## Handle servers that fail

```powershell
$result = Invoke-Command -ComputerName $servers -ScriptBlock { hostname } `
    -ErrorAction SilentlyContinue -ErrorVariable failed
$failed | ForEach-Object { "$($_.TargetObject): $($_.Exception.Message)" }
```

That gives you a list of the servers that didn't answer, so your report is complete.

## Credentials – safely

```powershell
$cred = Get-Credential        # prompts; the password stays encrypted in memory
Invoke-Command -ComputerName SRV01 -Credential $cred -ScriptBlock { whoami }
```

Never put passwords in scripts. In automation tools (Jenkins, GitHub Actions), use their credential store – see the Jenkins track.

## Common problems

| Error | Usual cause |
|---|---|
| *WinRM cannot complete the operation* | WinRM not running, firewall blocking 5985, or wrong name |
| *Access is denied* | Your account isn't a local admin (or in *Remote Management Users*) on the target |
| *The WinRM client cannot process the request… TrustedHosts* | Connecting by IP or to a non-domain machine – use the DNS name, or configure HTTPS/TrustedHosts carefully |
| Commands work locally but fail remotely on a network share | The **second hop**: your credentials aren't passed on from the remote server. Avoid the hop, or use approved delegation |

## FAQ

**Is remoting safe to leave enabled?**
Yes, when it's limited to admin networks with the firewall and only admins have rights. It's far safer than RDP for routine admin work, because it's scriptable and logged.

## What's next

Next: [Inventory reports with CIM](/learn/powershell-cim-inventory-reports/).
