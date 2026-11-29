---
title: "Deploy a Windows Server VM in Azure (Portal and PowerShell)"
description: "Create a Windows Server VM in Azure step by step: resource group, size, image, network and NSG, secure admin access with Bastion or restricted RDP, and cleaning up to avoid charges."
category: cloud
level: Beginner
order: 2
read_time: 11
practice: az-admin
tags: [Azure, Windows Server, Cloud, Virtual Machines, Beginner]
keywords: [create windows vm azure, new-azvm example, azure bastion rdp, azure nsg rdp restrict ip, azure vm cost cleanup]
---

This guide walks through your first Windows Server VM in Azure – and shows how to keep it secure and cheap. Use a free/trial subscription or a lab subscription from your company, never production.

## Plan first

| Decision | Lab choice | Why |
|---|---|---|
| **Resource group** | `rg-winops-lab` | Everything for the lab in one place – easy to delete |
| **Region** | Close to you, e.g. Central India | Low latency |
| **Image** | Windows Server 2022 or 2025 Datacenter | Current, supported |
| **Size** | A small B-series or D2-series | Enough for a lab |
| **Admin access** | **Azure Bastion**, or RDP only from your own IP | Never open RDP to the internet |

## Option 1: Azure portal

1. **Create a resource → Virtual machine**.
2. **Basics**: subscription, resource group *rg-winops-lab* (create new), name *vm-lab-win01*, region, image *Windows Server 2022 Datacenter*, size.
3. **Administrator account**: a username (not *administrator*) and a strong password.
4. **Inbound port rules**: choose **None** if you'll use Bastion; otherwise allow RDP and restrict it in the next step.
5. **Disks**: Standard SSD is fine for a lab.
6. **Networking**: a new VNet and subnet are created for you. Public IP: **None** with Bastion.
7. **Management**: enable **auto-shutdown** (e.g. 20:00 your time) – the best cost-saving setting for labs.
8. **Review + create**.

## Option 2: Azure PowerShell

```powershell
Install-Module Az -Scope CurrentUser        # once
Connect-AzAccount

$rg = 'rg-winops-lab'; $loc = 'centralindia'
New-AzResourceGroup -Name $rg -Location $loc

$cred = Get-Credential -Message 'Local admin for the VM (not "administrator")'

New-AzVM -ResourceGroupName $rg -Location $loc -Name 'vm-lab-win01' `
    -Image 'Win2022Datacenter' -Size 'Standard_B2s' `
    -Credential $cred -VirtualNetworkName 'vnet-lab' -SubnetName 'snet-servers' `
    -SecurityGroupName 'nsg-lab-win01' -OpenPorts 3389
```

`-OpenPorts 3389` opens RDP **to the whole internet** – fix that immediately by restricting the rule to your IP:

```powershell
$myIp = (Invoke-RestMethod https://api.ipify.org)
$nsg  = Get-AzNetworkSecurityGroup -ResourceGroupName $rg -Name 'nsg-lab-win01'
$rule = $nsg.SecurityRules | Where-Object DestinationPortRange -contains '3389'
$rule.SourceAddressPrefix = @("$myIp/32")
$nsg | Set-AzNetworkSecurityGroup
```

(Or omit `-OpenPorts` and use Bastion.) VM size and image names change over time – check what's available in your region with `Get-AzVMSize -Location $loc`.

## Connect securely

- **Azure Bastion**: VM → **Connect → Bastion** – RDP in the browser, no public IP or open port on the VM. The best choice beyond a quick lab (it has an hourly cost).
- **RDP**: only with the NSG rule limited to your IP, as above.

## First steps inside the VM

The same as any Windows server ([Windows Server basics](/learn/windows-server-basics-roles-features-server-manager/)): check updates, set the time zone, and install only the roles you need. In real environments, VMs join the domain and receive their configuration from Group Policy or Ansible – not by hand.

## Clean up – avoid surprise bills

```powershell
Remove-AzResourceGroup -Name 'rg-winops-lab' -Force
```

Deleting the resource group removes the VM, disks, IPs and network in one go. Stopping a VM from the portal ("Stopped (deallocated)") stops compute charges, but disks are still billed.

## What's next

Next: [Launch a Windows EC2 instance in AWS](/learn/aws-launch-windows-ec2-instance/).
