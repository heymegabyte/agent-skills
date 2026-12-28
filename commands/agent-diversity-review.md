---
description: "Review specialist assignments and independence using actual run evidence."
argument-hint: "[run id or scope, optional]"
disable-model-invocation: true
---

Run the Agent Diversity Review gate per [[agent-selection]].

**Purpose** — check whether the assigned roles matched the work and required independence.

**When to use** — at the end of every multi-agent run; mandatory inside [[final-review]].

**Inputs** — `$ARGUMENTS` (optional scope); else the current/last run's agent set.

Emit this exact table:

| Review Question | Result | Action Taken |
|---|---|---|
| Did we use a specialist for each distinct role? | | |
| Any role handled by a generic worker that needed a specialist? | | |
| Any two agents with overlapping scope? | | |
| Did each agent have a concrete output contract? | | |
| Was independent work parallelized? | | |
| Did review/approval get its own agent? | | |

Use observed assignments, actual outputs and reviewer records. Fill every cell. Distinguish unavailable evidence from a failed check. A generic role is acceptable when qualified and explicitly permitted.

Return findings to the change owner. Preserve one implementation owner and independent review where required. Route repeatable improvements through [the lesson command](update-agentskills.md) only within authorization. A review does not grant permission to change configuration.
