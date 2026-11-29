---
title: "Designing Alerts and Dashboards People Trust (and Reducing Alert Noise)"
description: "How to design alerts that fire only when someone must act, route them to the right people, write runbooks, and build dashboards that answer 'is it healthy?' in five seconds."
category: monitoring
level: Advanced
order: 5
read_time: 11
practice: sre-monitor
tags: [Monitoring, Alerting, Dashboards, SRE, On-call, Advanced]
keywords: [reduce alert fatigue, alert design best practices, runbook template, monitoring dashboard design, actionable alerts]
---

The most common monitoring problem isn't missing data – it's too many alerts. When the on-call phone buzzes 80 times a night, people mute it, and the one real outage gets missed. This guide is about making every alert count.

## The test for every alert

Ask four questions. If any answer is "no", it shouldn't page anyone:

1. **Is it urgent?** Does it need action now, not tomorrow?
2. **Is it actionable?** Is there something the receiver can do?
3. **Is it real?** Does it reflect user impact or imminent impact – not a harmless blip?
4. **Is it owned?** Does it go to the team that can fix it?

## Alert on symptoms, investigate with causes

- **Page on symptoms** users feel: site down, error rate up, latency over target, job not completed by its deadline.
- **Show causes on dashboards** (high CPU, one disk at 85%, a service restart) and use them during investigation.

CPU at 95% with users perfectly happy isn't an emergency. Error rate at 5% is, even if every server graph looks fine.

## Severity levels

| Severity | Meaning | Delivery |
|---|---|---|
| **Critical / P1** | Users affected now, or will be within the hour | Page on-call, any time |
| **Warning / P2** | Needs attention today (disk will fill in 3 days) | Ticket / team channel, working hours |
| **Info** | Useful context | Dashboard only – no notification |

Most alerts should be warnings. If more than a few alerts a week page someone at night, review them.

## Make alerts resistant to noise

- **Duration**: require the condition for a period (`for: 15m`) instead of single samples.
- **Prediction instead of thresholds**: "disk will be full in 4 hours" is more useful than "disk at 90%" on a huge volume.
- **Grouping**: one alert for "12 web servers unreachable" (probably a network issue), not 12 separate pages.
- **Dependencies / inhibition**: if the data centre is down, suppress the alerts for everything inside it.
- **Maintenance windows**: silence alerts during approved patching.

## Every alert needs a runbook

Link a short runbook in the alert. A useful template:

```markdown
# Alert: WindowsDiskLow

**What it means:** a volume has < 10% free for 15 minutes.
**Impact:** apps can fail to write logs/data; Windows Update fails.
**Check:**
1. Which folder grew? `Get-ChildItem D:\ -Directory | ...` (largest folders)
2. Known culprits: IIS logs, app logs, temp files, old installers.
**Fix:**
- Clean up per the log retention policy, or extend the volume.
**Escalate to:** storage team if the volume can't be extended.
```

If you can't write a runbook for an alert, ask whether it should exist.

## Review alerts regularly

Once a month, look at every alert that fired:

- Was it real? Did someone act? Could it have been prevented?
- Delete or downgrade alerts that never lead to action.
- Automate the fix where the action is always the same (e.g. clean temp files), and alert only if automation fails.

Track a simple number: **pages per on-call week**. Watch it go down.

## Dashboards that work

- **One question per dashboard**: "Is payroll healthy?", "How is patching going?"
- **Top row: the golden signals** (latency, traffic, errors, saturation) with clear green/red thresholds.
- **Then details** for diagnosis – per server, per component.
- **Consistent time ranges** and units; label axes.
- **Annotations** for deployments and changes, so you can see "it broke right after the release".
- Fewer, bigger panels beat 40 tiny ones.

## FAQ

**Should every server have CPU and memory alerts?**
As dashboard data and warnings, yes. As pages, usually not – page on the service's symptoms instead.

## What's next

Next: [SLOs, SLIs and error budgets](/learn/sre-slos-slis-error-budgets/).
