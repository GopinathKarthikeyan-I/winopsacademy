---
title: "Cloud Basics for Windows Admins: IaaS, PaaS, Regions and Shared Responsibility"
description: "The cloud concepts every Windows admin needs: IaaS vs PaaS vs SaaS, regions and availability zones, the shared responsibility model, cost basics, and how Azure and AWS names map to each other."
category: cloud
level: Beginner
order: 1
read_time: 9
practice: az-core
tags: [Cloud, Azure, AWS, Beginner]
keywords: [cloud basics for sysadmins, iaas paas saas explained, azure vs aws terminology, availability zones explained, shared responsibility model]
---

Moving to the cloud doesn't make Windows skills obsolete – the servers still need patching, monitoring, AD, DNS and backups. What changes is how you get the infrastructure, who's responsible for which layer, and how you pay for it.

## IaaS, PaaS, SaaS

| Model | You manage | Provider manages | Example |
|---|---|---|---|
| **IaaS** – Infrastructure | OS, patching, apps, data | Hardware, hypervisor, data centre | Azure VMs, AWS EC2 |
| **PaaS** – Platform | Your app and data | OS, runtime, patching, scaling | Azure App Service, AWS RDS, Azure SQL Database |
| **SaaS** – Software | Your data and users | Everything else | Microsoft 365, ServiceNow |

"Lift and shift" migrations usually start as **IaaS** – the same Windows servers, running in the cloud. Over time, teams move suitable pieces to PaaS to reduce maintenance.

## Shared responsibility

The provider secures **the cloud** (physical buildings, hardware, hypervisor). You secure **what you put in it**: OS patching, firewall rules, identities, data and access. A misconfigured security group is your responsibility, not the provider's.

## Regions and availability zones

- A **region** is a geographic area (e.g. Central India, Mumbai, US East).
- An **availability zone** is a separate data centre (power, cooling, network) within a region.
- Put redundant servers in **different zones** so one data-centre failure doesn't take both down.
- Choose regions based on users' location, data-residency rules, available services and price.

## Azure vs AWS vocabulary

| Concept | Azure | AWS |
|---|---|---|
| Virtual server | Virtual Machine | EC2 instance |
| Private network | Virtual Network (VNet) | VPC |
| Firewall rules for VMs | Network Security Group (NSG) | Security Group |
| Disk | Managed Disk | EBS volume |
| Object storage | Blob Storage | S3 |
| Identity & access | Microsoft Entra ID + Azure RBAC | IAM |
| Grouping resources | Resource group / subscription | Account / tags |
| Monitoring | Azure Monitor | CloudWatch |
| Infrastructure as code (native) | Bicep / ARM templates | CloudFormation |

Learn one deeply; the other becomes mostly a matter of new names.

## Cost basics

- You pay for what you **allocate**, often per second or hour: VM size, disks, outbound data, licences.
- A stopped-but-allocated VM may still cost money; disks always do.
- Savings: right-size VMs, shut down non-production at night, reserved instances / savings plans for steady workloads, and **Azure Hybrid Benefit** / license mobility for existing Windows Server licences.
- **Tags** (owner, environment, cost centre) on everything make the bill readable.

## What stays the same

Patching, monitoring, backups, AD and DNS, change control, least privilege and good documentation all still apply. The cloud adds automation options – and makes mistakes reach the internet faster if you skip them.

## What's next

Next: [Deploy a Windows Server VM in Azure](/learn/azure-deploy-windows-server-vm/) or [Launch a Windows EC2 instance in AWS](/learn/aws-launch-windows-ec2-instance/).
