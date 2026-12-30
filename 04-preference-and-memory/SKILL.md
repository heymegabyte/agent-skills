---
name: "preference-and-memory"
description: "Use when recording a user correction, repeated preference or customer feedback. Separates project-specific memory from durable preferences and tracks confidence."
metadata:
  version: "2.2.1"
  updated: "2026-12-22"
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

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~1300 -->

Use current instructions first. Separate a request for this turn from a confirmed preference for future work. Silence grants no additional permission.

## Auto-memory system

Inspect the active client's memory settings. In Claude Code, use `/memory` to find the current project store. A disabled or unavailable store is not a successful write.

## Memory types and candidate signals

Even explicit save requests require authorization, scope, privacy and destination checks.

- **user** — roles, goals, preferences, responsibilities and expertise
- **feedback** — corrections and confirmations
- **project** — initiatives, decisions, milestones, incidents, owners, reasons and deadlines
- **reference** — external resources

## Example topic file

Use the active client’s supported format. This synthetic note illustrates a confirmed project preference.

```markdown
---
name: report-format
description: "Preferred project report format"
metadata:
  type: feedback
---

For this project, lead release reports with a short summary.

**Why** — Readers need the release decision first.
**How to apply** — Follow the decision with test results and limitations.
```

Keep the rationale tied to the evidence. Omit it when the reason is unknown.

## Memory routing

Use `bin/scoped-learning-router.ts` for shared records. Route public project facts to project docs, general procedures to canonical skills and preferences to the scoped preference store.
Include evidence IDs, source revision and project identity where required. Supply `expectedRevision` on correction and reread after a conflict.

## MEMORY.md index

Keep one short pointer per topic file.

```md
- [Release report format](report-format.md) — decision and test results
```

With [auto memory](https://code.claude.com/docs/en/memory) enabled, Claude Code initially reads up to 200 lines or 25 KB of the index, whichever comes first. Keep details in linked topic files.

## Confidence levels

- Mark direct statements explicit and preserve their actual scope. Treat confirmations as evidence for the particular decision.
- The router rejects inferred candidates below 0.70. Preferences require explicit confirmation at every confidence level.
- Leave uncertain or consequential assumptions in the working ledger. Ask only when their resolution is required.

## Choose a reference

- Apply [engineering and communication defaults](brian-decision-model.md) when the current request leaves room for judgment.
- Interpret [customer feedback](brian-voc-data.md) and check the scoped example before recording a correction.
- Review [behavioral design and accessibility](wisdom-and-human-psychology.md) when feedback concerns a product experience.

## Brian's preferences

- Follow `rules/brian-preferences.md` for concise delivery, one supported recommendation and complete code.
- Continue reversible work within the existing grant. Check current repository instructions and `rules/main-only-branch.md` for publication.
- A repeated prompt warrants checking the outcome. Preserve existing scope unless the user changes it.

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

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Resolve shared memory/auth primitives through this skill's `config/theme-tools-skill-map.json` entry and the canonical `rules/theme-tools-skill-integration.md` procedure.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
