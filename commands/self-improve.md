---
description: "Turn verified recurring defects into tested, reusable improvements."
argument-hint: "[what the run revealed, optional]"
disable-model-invocation: true
---

<!-- <SUBAGENT-STOP>: skip this skill when running inside a subagent. Meta-skills must not leak into spawned subagent contexts. Source: obra/superpowers `using-superpowers` skill. -->
<SUBAGENT-STOP/>

Run a post-run learning pass per [[prompt-as-training-signal]].

**Purpose** — convert a finished major run into durable, reusable improvements to global config.

**When to use** — after any large multi-agent run, website build, or feature wave; whenever a run "felt" inefficient.

**Inputs** — `$ARGUMENTS` (optional notes); else introspect the current/last run.

Ask + answer each:

- Missing agents? (a role got done by a generic worker that deserves a specialist per [[agent-selection]])
- Weak routing? (wrong model/effort, wrong agent picked)
- Repeated mistakes? (confirm repeated failures against the same underlying cause)
- Unclear prompts? (ambiguity that cost a round-trip)
- Fragile config? (hooks/settings that broke)
- Missing tests/docs/evals/approval-gates?
- Poor parallelization? (serialized independent work per [[monitor-orchestration]])
- Weak review? (final review missed something)

For each candidate, record the observed failure, reusable remedy, destination, owner and regression check. Exclude private transcripts and one-off project details. Distinguish a recurring defect from repeated submissions of one request.

Use [the lesson command](update-agentskills.md) for authorized shared improvements. Verify the behavior after the edit and record residual gaps. Stop when the next pass produces no justified change. Never recursively invoke this command from a review.
