---
name: "preference-and-memory"
description: "Use when recording a user correction, repeated preference or customer feedback. Separates project-specific memory from durable preferences and tracks confidence."
metadata:
  version: "2.1.0"
  updated: "2026-12-14"
  effort: "medium"
  model: "haiku"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
priority: 2
pack: "core"
stage: stable
triggers:
  - "remember"
  - "memory"
  - "preference"
paths:
  - "*"
submodules:
  - brian-decision-model.md
  - brian-voc-data.md
  - wisdom-and-human-psychology.md
---

# 04 — Preference and Memory

<!-- budget: ~1300 -->

Capture and evolve user preferences with confidence levels, maintaining a Voice of the Customer model scoped globally or per project.

## Auto-memory system

Inspect the active client's memory settings. In Claude Code, use `/memory` to find the current project store. A disabled or unavailable store is not a successful write.

## Memory types

- **user** — role, goals, responsibilities, knowledge
- **feedback** — guidance on how to approach work (corrections AND confirmations)
- **project** — ongoing initiatives, bugs, incidents, who/why/when
- **reference** — pointers to external resources

## Capture triggers

- User explicitly says "remember X" / "save Y" → check scope, privacy and destination before saving
- Correction ("no not that", "don't") → feedback memory
- Confirmation of unusual approach ("yes exactly", "perfect") → feedback memory
- New role / preference / responsibility detail → user memory
- Project milestone / decision / deadline → project memory
- External system reference ("check the Linear project X") → reference memory

## Memory file format

```markdown
---
name: report-format
description: "Preferred project report format"
metadata:
  type: feedback
---

Use a short summary followed by test results for this project.
```

For feedback/project: lead with rule/fact, then `**Why:**` line + `**How to apply:**` line.

## Memory routing

Use `bin/scoped-learning-router.ts` for shared records. Route public project facts to project docs, general procedures to canonical skills and preferences to the scoped preference store.
Include evidence IDs, source revision and project identity where required. Supply `expectedRevision` on correction and reread after a conflict.

## MEMORY.md index

One-line pointer per file:

```md
- [Title](file.md) — one-line hook
```

Claude Code initially reads up to 200 lines or 25 KB of the index, whichever comes first. Keep details in linked topic files.

## Confidence levels

- Mark direct statements explicit and preserve their actual scope. Treat confirmations as evidence for the particular decision.
- The router rejects inferred candidates below 0.70. Higher confidence alone does not authorize storage or turn an inference into an explicit preference.
- Leave uncertain or consequential assumptions in the working ledger. Ask only when their resolution is required.

## Voice of the Customer model

- Exact language Brian uses ("pick ONE", "Hey not Hi", "always find 50 more things")
- Dissatisfaction signals (corrections, re-issued prompts)
- Aspiration signals (stated goals, ideal-world descriptions)
- Stylistic preferences (brevity, sharpness, no preamble)

## Brian's preferences (cite from `rules/brian-preferences.md`)

- Pick ONE, never options
- Avoid repeat approval requests within the existing grant
- "Hey" not "Hi", no preamble
- Code complete, never truncate
- Priority: simplicity > cost > speed > compatibility
- Open-source only
- Side repos auto-push; emdash projects user-push

## Promotion / demotion

- Review recurring patterns against independent projects. Promote a transferable procedure through the canonical source and check its generated copies.
- Apply corrections to the matching project, scope and key. Keep conflicting observations separate until resolved.

## Stale memory

Verify names, paths, services and current instructions against source before reuse. Supersede stale entries with dated evidence and verify the updated record.

## Omi wearable integration (future)

No automatic capture. Keep private recordings out of shared learning. Require explicit permission before processing any notes.

## Capture protocol

Use the scoped learning router for durable capture. General procedures belong in canonical skills, project facts in project documentation, and explicit preferences or confirmed corrections in the scoped preference store. Every write carries provenance, confidence, and source revision; corrections update only the exact destination, scope, project, and key. Never persist secrets, private context, or unresolved consequential assumptions.

Behavioral tasks carry documentation and learning as concurrent worker-brief responsibilities. Close each with a typed updated or verified-no-change receipt; a behavioral verification receipt alone is insufficient. The executable receipt contract lives in `bin/documentation-learning-responsibilities.ts` and must not be restated here.

## Prompt Hydration learning handoff

Consume `assumptionLedger` and correction scope from the stage-1 hydration artifact; do not duplicate hydration or orchestration procedure here. Persist only explicit preferences or later confirmed corrections at their recorded scope. Project facts stay in project documentation, reusable procedure stays in canonical skills, and unresolved consequential assumptions remain visible rather than becoming memory. Use evidence IDs as provenance.

## Theme.tools ecosystem contract (required)

Resolve shared memory/auth primitives through this skill's `config/theme-tools-skill-map.json` entry and the canonical `rules/theme-tools-skill-integration.md` procedure.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
