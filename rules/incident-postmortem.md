---
name: "incident-postmortem"
priority: 3
pack: "infra"
triggers:
  - "postmortem"
  - "post-mortem"
  - "incident writeup"
  - "what went wrong"
  - "root cause writeup"
  - "retro on the outage"
paths:
  - "incidents/**"
  - "postmortems/**"
---

# Incident Postmortem (solo, blameless)

A tight, blameless template for after an incident is resolved. Pairs with the `incident-responder` agent (which handles the live incident) and `[[error-recovery]]` (which handles the fix). Absorbed from rockscy/solo-skills `postmortem-solo`.

## Template — ≤350 words total, hard budgets

- **What happened** (≤60w) — factual bullets, no interpretation.
- **Impact** (≤40w) — quantify the damage (users, revenue, downtime, data).
- **Timeline** (≤100w) — trigger → resolution with timestamps.
- **Root cause(s)** (≤80w) — **5 Whys until systemic** (stop at a system/default, not a person).
- **Changes** (≤60w) — **max 2 concrete actions**, each with owner + due date + **verification method**.

## The central question

*"What system, habit, or default could change so next-month-me cannot repeat this mistake — even while tired?"* Answers point to automation, alerts, guards, flags, tests — **never willpower**. This is the solo-builder version of blameless: the "who" is always you; the only useful output is a system change. Prefer a hook/flag/test over "be more careful" (per `hooks > rules > skills > prompts`).

## Output destination

- Append to `CHANGELOG.md` (customer-facing summary if user-visible) + file the 2 actions as tracked TODOs/issues with due dates. If a change is a new guard, wire it in the **same turn** (`[[prompt-as-training-signal]]`).

## When NOT to use

- Incident still active — **fix first**, write later.
- You want emotional processing — that's a walk or a friend; this is cold analysis.
- A routine setback — not every bump needs a postmortem.

## See

- `agents/incident-responder.md` (live incident) · `[[error-recovery]]` (self-heal + regression test) · `[[prompt-as-training-signal]]` (fold the lesson into the durable layer same-turn) · `[[customer-facing-changelog]]`.
- Source: [rockscy/solo-skills `postmortem-solo`](https://github.com/rockscy/solo-skills).
