---
title: "Cloud Storage and Backup for Windows Servers"
description: "Disks, file shares and object storage in Azure and AWS explained for Windows admins, plus how to back up and restore cloud VMs – snapshots, backup vaults, retention and restore tests."
category: cloud
level: Intermediate
order: 5
read_time: 11
practice: backup
tags: [Cloud, Storage, Backup, Azure, AWS, Intermediate]
keywords: [azure managed disk types, aws ebs gp3, azure files smb windows, azure backup vm restore, aws backup windows ec2]
---

In the cloud you choose storage per workload and pay per GB and performance level. Backup doesn't happen by itself either – a VM running in the cloud can lose data just like one on-premises. This guide covers both.

## Three kinds of storage

| Type | Azure | AWS | Windows use |
|---|---|---|---|
| **Block (disks)** | Managed Disks | EBS volumes | C: and data drives of VMs |
| **File (SMB shares)** | Azure Files | FSx for Windows File Server | Shared folders, home drives, app shares |
| **Object** | Blob Storage | S3 | Backups, logs, installers, archives |

### Disks

- Performance tiers: Standard HDD → Standard SSD → Premium SSD (Azure); `st1`/`sc1` HDD → `gp3` → `io2` (AWS).
- Performance often depends on **size and provisioned IOPS/throughput** – a small disk can be slow even on a premium tier.
- Use **separate data disks** for application data and logs, as you would on-premises.
- Disks are billed while they exist, even when the VM is stopped.

### File shares

- **Azure Files** offers SMB shares that can join your AD for NTFS-style permissions.
- **Amazon FSx for Windows File Server** is a managed Windows file server, joined to your domain.
- Both remove the need to run and patch your own file-server VM.

### Object storage

Accessed over HTTPS (not drive letters). Ideal for backup copies, logs and software installers. Use **lifecycle rules** to move old data to cheaper tiers (cool/archive, S3 Glacier) automatically.

## Backup options

| Method | What it gives you | Watch out for |
|---|---|---|
| **Snapshots** | Fast point-in-time copy of a disk | Not a full backup strategy; often same region; costs grow |
| **Azure Backup / AWS Backup** | Scheduled VM backups, retention policies, file-level restore | Configure policies per environment |
| **App-level backups** | SQL Server backups to object storage, etc. | Needed for consistent database restores |

Example: an Azure Backup policy might keep daily backups for 30 days, weekly for 12 weeks and monthly for 12 months. AWS Backup uses **backup plans** with similar rules, assigned by tags (e.g. `backup=daily`).

### Application consistency

For Windows, the backup services use **VSS** to take application-consistent backups of VMs (so SQL Server or Exchange data is in a consistent state). Check that the backup agent/extension reports VSS success.

## The 3-2-1 rule still applies

- **3** copies of data
- on **2** different storage types
- **1** copy off-site / in another region – and ideally **immutable** (can't be deleted or encrypted by ransomware: Azure Backup soft delete/immutable vaults, AWS Backup Vault Lock, S3 Object Lock).

## Test restores – a backup you haven't restored isn't a backup

Every quarter, for a sample of servers:

1. Restore a VM (or disk) into an **isolated** network.
2. Restore individual files to an alternate location.
3. For databases, restore and run a quick query.
4. Record how long it took – that's your real recovery time.

## Cost tips

- Delete old snapshots and unattached disks (a monthly report helps).
- Right-size disks and tiers to the measured IOPS, not guesses.
- Use lifecycle rules for logs and backups in object storage.

## What's next

Next: [Plan a VMware to cloud migration for Windows servers](/learn/plan-vmware-to-cloud-migration-windows/).
