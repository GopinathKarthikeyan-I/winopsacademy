---
title: "SRE Interview Questions: Incidents, SLOs, Toil and Postmortems"
description: "Prepare for Site Reliability Engineering interviews: incident command, SLOs and error budgets, reducing toil, blameless postmortems and on-call – with model answers and a sample incident walkthrough."
category: interview-prep
level: Advanced
order: 5
read_time: 12
practice: sre-incident
tags: [Interview Prep, SRE, Incident Management, Postmortem, Advanced]
keywords: [sre interview questions, incident management interview questions, blameless postmortem template, toil reduction examples, on call interview questions]
---

SRE interviews go beyond tools. They test how you behave in an outage, how you measure reliability, and how you make sure the same failure doesn't happen twice. Here are the core questions and strong answers.

## Incident response

**1. Walk me through how you handle a major incident.**

1. **Acknowledge and assess** – what's the user impact and how many are affected? Declare an incident at the right severity.
2. **Assign roles** – incident commander (coordinates, decides), operations lead (hands on keyboard), communications lead (updates stakeholders at a fixed cadence).
3. **Mitigate first, root cause later** – roll back the change, fail over, add capacity, disable the feature. Restoring service beats understanding it.
4. **Keep a timeline** – what was seen, done and decided, with times.
5. **Resolve and verify** with monitoring and the service owner.
6. **Postmortem** within a few days.

**2. You suspect a recent change caused the outage, but you're not sure. Roll back?**
Usually yes, if rolling back is safe and quick: it's the fastest way to test the hypothesis and restore service. Investigate afterwards.

**3. How do you communicate during an incident?**
Regular updates (e.g. every 30 minutes) even with no news: impact, what's being done, next update time. Plain language for business stakeholders; detail in the technical channel.

## Reliability targets

**4. Explain SLI, SLO, SLA and error budget.**
SLI: a measure of user experience (good events ÷ total). SLO: the target for it over a period (99.9% over 30 days). SLA: a contract with penalties, looser than the SLO. Error budget: 100% − SLO – the failure you can "spend" on changes and incidents. ([SLO guide](/learn/sre-slos-slis-error-budgets/))

**5. How much downtime does 99.9% allow per month?**
About 43 minutes in a 30-day month (0.1% of 43,200 minutes).

**6. What happens when the error budget runs out?**
Slow down risky changes and spend engineering time on reliability until the service is back within its SLO – agreed with product/business in advance as a policy, not argued during a crisis.

## Toil and automation

**7. What is toil?**
Manual, repetitive, automatable work that scales with the size of the system and leaves no lasting value – e.g. manually restarting a service, clearing disk space, creating accounts by hand. SRE teams aim to keep toil below about half their time and automate the rest.

**8. Give an example of toil you eliminated.**
STAR answer: the manual task, how often and how long it took, what you automated (with safety checks), the result in hours saved or incidents prevented. Keep client and system names generic.

## Postmortems

**9. What makes a good postmortem?**
Blameless – focused on systems and processes, not who made the mistake. Contents:

```text
Summary and impact (who, how long, how badly)
Timeline (detection → mitigation → resolution)
Root cause and contributing factors
What went well / what went badly / where we got lucky
Action items – each with an owner and due date
```

The action items matter most: better monitoring, safer deployments, automation, runbooks.

**10. Why blameless?**
People hide information when they fear blame, and you lose the facts you need to fix the system. Most incidents come from systems that made a mistake easy – fix the system.

## On-call and monitoring

**11. How do you reduce alert fatigue?**
Page only on user-facing symptoms that need action now; route warnings to tickets; require sustained conditions; group related alerts; attach runbooks; review every page monthly and remove alerts nobody acts on. ([Alert design guide](/learn/designing-alerts-dashboards-reduce-noise/))

**12. Monitoring vs observability?**
Monitoring watches known failure modes with predefined checks and dashboards. Observability is the ability to understand new, unknown problems from rich telemetry – metrics, logs and traces you can explore.

## Sample: practise this out loud

> "At 09:10 the payroll site starts returning 500 errors for all users. A deployment went out at 09:00."

A strong answer: declare an incident, confirm scope from monitoring, roll back the 09:00 deployment, verify errors drop, communicate, then investigate the deployment in a lab, write a postmortem, and add a pre-deploy test and a canary step so it can't recur silently.

## What's next

You've completed Interview prep. Test yourself with the [mock exams](/academy/), and revisit any track where the answers felt shaky.
