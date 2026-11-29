---
title: "Windows Server Interview Questions: 12 Real-World Scenarios with Model Answers"
description: "Scenario-based Windows Server interview questions – AD, DNS, GPO, IIS, patching, performance and RDP – with structured model answers that show how an experienced admin thinks."
category: interview-prep
level: Intermediate
order: 2
read_time: 14
practice: rw-cases
tags: [Interview Prep, Windows Server, Active Directory, Troubleshooting, Intermediate]
keywords: [windows server interview questions scenario based, active directory interview questions, group policy interview questions, iis interview questions, windows admin interview answers]
---

Experienced Windows interviews are mostly scenarios: "this broke – what do you do?" Here are twelve common ones with model answers. Don't memorise them; learn the **pattern** – clarify, check in a sensible order, explain why, fix, prevent.

## Active Directory

**1. A user's account keeps getting locked out every few minutes.**
Find *where* the bad passwords come from. On the PDC emulator, check Security event **4740** (lockout) – it shows the *Caller Computer Name*. Then on that machine look for the cause: a mapped drive or scheduled task with an old password, a phone syncing mail, a service running under the user's account, saved credentials in Credential Manager. Fix the source, then unlock. Prevent: don't run services as user accounts; use service accounts or gMSAs.

**2. Users can't log in to one site; other sites are fine.**
Suspect site-local infrastructure: are that site's domain controllers up and reachable? Does DNS give clients a local DC (`nltest /dsgetdc:contoso.local`)? Is replication healthy (`repadmin /replsummary`)? Check the site/subnet definitions in AD Sites and Services and the WAN link.

**3. How would you safely clean up inactive accounts?**
Report first (`Search-ADAccount -AccountInactive`), agree the rule with the business, disable and move to a quarantine OU, keep for a retention period, then delete. Exclude service accounts after checking with owners. Ensure the AD Recycle Bin is enabled.

## DNS and networking

**4. An app works by IP but not by name.**
DNS. `Resolve-DnsName` from the client – does it resolve, to the right IP? Ask a specific DNS server to rule out caching. Check the record and the client's DNS servers. If recently changed, it's probably cache/TTL.

**5. A newly built server can't join the domain.**
Most often DNS: the server must use the domain's DNS servers to find a DC (`_ldap._tcp.dc._msdcs` SRV records). Then: time difference (Kerberos tolerates 5 minutes), firewall ports to DCs, and rights to join computers to the target OU.

## Group Policy

**6. A new GPO isn't applying to a server.**
`gpresult /h` on the server. Check: is the server in the linked OU? Is the setting in the Computer half? Security filtering and Read rights? A later GPO overriding it? Link enabled? Then the GroupPolicy Operational log for errors reaching SYSVOL. (See the [GPO guide](/learn/group-policy-create-link-troubleshoot/).)

## IIS and applications

**7. A website returns 503 Service Unavailable.**
The app pool has stopped – usually Rapid-Fail Protection after repeated crashes, or the identity's password changed. Check the app pool state, the System log (WAS events) and the Application log for the crash. Start it, fix the cause (password, missing dependency, bad deployment).

**8. An HTTPS site suddenly shows certificate errors for everyone.**
Expired certificate, or a renewed one not bound. Check the binding's certificate and its expiry; bind the renewed one; restart nothing else. Prevent: certificate expiry monitoring 30 days ahead.

## Patching and changes

**9. After patching, an application doesn't work.**
Compare services before and after (you captured them – right?). Check event logs since the reboot. If a specific update is the cause, raise it, uninstall on the affected server or roll back the snapshot, and hold it on the remaining servers. Communicate early.

**10. How do you patch a two-node cluster without downtime?**
Pause and drain node 1 (roles move to node 2), patch and reboot it, verify, resume; fail roles back if needed; repeat for node 2. Or use Cluster-Aware Updating, which automates exactly that.

## Performance and access

**11. A server is slow but CPU is only 30%.**
CPU isn't the only resource. Check memory (available MB, paging), disk latency (Avg. Disk sec/Read > 25 ms is a problem), disk free space, and network. Then the app's own dependencies – a slow database makes the app server look slow. ([Performance guide](/learn/windows-server-performance-cpu-memory-disk/))

**12. RDP to a server fails with "the maximum number of connections".**
Disconnected sessions are holding the slots. Remotely: `quser /server:SRV01`, then `logoff <ID> /server:SRV01`, or `mstsc /admin`. Prevent with a GPO limit for disconnected sessions, or automation ([RDP sessions guide](/learn/log-off-disconnected-rdp-sessions-powershell/)).

## How to practise

Answer each scenario out loud in under two minutes, then compare with the model answer. Test yourself further with the [practice questions](/academy/).

## What's next

Next: [PowerShell and automation interview questions](/learn/powershell-automation-interview-questions/).
