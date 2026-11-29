---
title: "Plan a VMware to Cloud Migration for Windows Servers"
description: "A practical migration plan for Windows servers moving from VMware to Azure or AWS: discovery, dependency mapping, choosing rehost vs rebuild, waves, testing, cutover and rollback."
category: cloud
level: Advanced
order: 6
read_time: 13
practice: migrate
tags: [Cloud Migration, VMware, Windows Server, Azure, AWS, Advanced]
keywords: [vmware to azure migration plan, vmware to aws migration windows, rehost vs rebuild migration, migration waves cutover plan, azure migrate aws mgn]
---

Migrating a few hundred Windows servers to the cloud is less about tools and more about planning: knowing what each server does, what it depends on, and how you'll prove it works afterwards. This guide gives you a structure that works whichever cloud you choose.

## Phase 1: Discover

Build an inventory of every server, with more than just CPU and RAM:

- OS version and edition, installed **roles and features**, installed software and versions
- **Services** and **scheduled tasks** that aren't part of Windows (these are your app's moving parts)
- IIS sites, bindings and certificates
- File shares and their permissions
- Disk sizes and actual usage; performance peaks (to size the cloud VM)
- Owner, business criticality, maintenance windows

Tools: **Azure Migrate** discovery appliance or **AWS Application Discovery Service**, plus your own PowerShell inventory ([CIM inventory guide](/learn/powershell-cim-inventory-reports/)).

## Phase 2: Map dependencies

Servers rarely live alone. Find out who talks to whom:

- Network connections over a few weeks (dependency mapping in the discovery tools, or connection logs)
- Config files and connection strings (databases, file shares, APIs)
- Hard-coded IP addresses and host names
- Authentication: domain, service accounts, Kerberos delegation, certificates

Group tightly-connected servers into an **application group** that moves together. Moving half an app and leaving its database behind on a long network path is a common source of "it's slow after migration".

## Phase 3: Choose a strategy per app

| Strategy | What it means | When |
|---|---|---|
| **Rehost** ("lift and shift") | Replicate the VM as-is | Fastest; little change; most Windows servers start here |
| **Replatform** | Small changes, e.g. move a database to a managed service | Clear quick win |
| **Rebuild** | New server on a newer OS, reinstall and migrate the app and config | Old OS, messy servers, or to modernise |
| **Retire** | Turn it off | Nobody uses it (more common than you'd think) |
| **Retain** | Keep on-premises for now | Hard dependencies, licensing, latency |

Rehosting uses replication tools (Azure Migrate, AWS Application Migration Service). **Rebuilding** onto a newer Windows Server version is where scripted export/compare/restore of roles, IIS, services and tasks pays off – see [Migrate roles and features with PowerShell](/learn/migrate-windows-server-roles-and-features-powershell/).

Check OS support: very old Windows versions may not be supported for replication or in the target cloud.

## Phase 4: Prepare the landing zone

Before the first server moves: network ranges and connectivity to on-premises, DNS and AD reachability, identity and RBAC, security baseline, monitoring, backup policies, tagging and cost reporting. See the [networking](/learn/cloud-networking-vnet-vpc-security-groups/) and [storage & backup](/learn/cloud-storage-backup-windows-servers/) guides.

## Phase 5: Waves

- **Wave 0 – pilot**: 2–5 low-risk servers to prove the process end to end.
- Later waves of related application groups, increasing in criticality.
- Each wave has an owner sign-off, a date and a rollback plan.

## Phase 6: Test, cut over, verify

**Before cutover**

- Test-migrate (replicate) into an isolated network and let app owners test.
- Lower DNS TTLs a day or two before.
- Agree the go/no-go criteria and who decides.

**Cutover**

1. Stop the app on the source (or put it in maintenance mode); final sync.
2. Start in the cloud; update DNS / load balancers.
3. Smoke tests by the app owner.

**After**

- Compare against the source: services, scheduled tasks, IIS bindings, certificates, shares and permissions, event logs for errors.
- Keep the source **powered off but intact** for an agreed period – that's your rollback.
- Update the CMDB, monitoring, backup and documentation.

## Common gotchas

- Hard-coded IPs in configs and firewall rules
- Expired or missing certificates on rebuilt servers
- Service accounts whose passwords nobody knows
- Licensing (Windows, SQL Server, third-party software tied to hardware IDs)
- Time zone and regional settings on new builds
- Latency to systems that stayed on-premises

## What's next

You've completed the Cloud track. Next: prepare for interviews with [How to answer technical interview questions](/learn/how-to-answer-technical-interview-questions/).
