---
name: "goal-and-brief"
description: "Use when turning a domain, README or one-line idea into PROJECT_BRIEF.md. Identifies the audience, user need, business model and evidence gaps before implementation."
metadata:
  version: "2.1.0"
  updated: "2026-12-14"
  effort: "medium"
  model: "haiku"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules: []
priority: 2
pack: "website-build"
stage: beta
triggers:
  - "new project"
  - "project brief"
  - "goals"
paths:
  - "org:website_build"
---

# 02 — Goal and Brief

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~1200 -->

Establish the project thesis and maintain `PROJECT_BRIEF.md` as the source of truth before any code is written.

## Run FIRST on every new project / rebuild

Before code, write `PROJECT_BRIEF.md`. The brief drives every downstream decision (skill 05 stack, skill 06 build, skill 09 brand, skill 16 site mode).

> **One-line website prompt? Hand off after the brief**: `16-cinematic-website-prime-directive` is the prime directive (trumps generic 06-build); `website-build-manifest` is the acceptance index of every gate; `website-build-doctrine` is the Phase -1→8 sequence. Brief → manifest → doctrine → build.

## Organization evidence

Compare the owner's brief, actual services, public pages and corroborating listings. A domain suffix or a Places category alone cannot establish an organization's status.
Record unresolved classifications as gaps in the brief. Resolve conflicts before running the inventory gate.

For a confirmed category, write `_org_type.json` for `15-site-generation/validate-page-set-completeness.mjs`. Example for a verified local shop with two evidence IDs.

```json
{"org_type":"local","confidence":0.9,"evidence":["brief-01","services-02"]}
```

Supported codes are `saas`, `nonprofit`, `local`, `portfolio`, `gov`, `edu`, `church`, `healthcare` and `legal`.
Use `local` for a general local business. Keep the Schema.org entity type separately in the research record.

## PROJECT_BRIEF.md (source of truth)

```md
# {Project Name}

## Thesis
One sentence: what this project does + for whom + why now.

## Org type
{confirmed org_type code, evidence IDs and unresolved questions}

## Primary user
- Persona: {role + context}
- Job to be done: {task they're trying to accomplish}
- Success metric: {what "done" looks like for them}

## Business model
Separate observed prices and estimates. Leave unknown figures explicitly unverified.
- Revenue: {subscription / donation / one-time / B2B / B2C / ads}
- Pricing: {tier list w/ values}
- Margins: {high / medium / low + rationale}

## pSEO strategy (5 types)
Include only pages with distinct user needs and supporting evidence.
- Integration pages (`/integrations/{tool}`) — Y/N
- Comparison (`/compare/{a}-vs-{b}`) — Y/N
- Use-case (`/for/{audience}`) — Y/N
- Template (`/templates/{type}`) — Y/N
- Location (`/{city}-{service}`) — Y/N

## AI-native development approach
- AI-first features: {list}
- Verify model availability, cost and expected quality against representative tasks.
- AI vision QA on every visual surface

## Constraints
- Budget
- Timeline
- Compliance (HIPAA / SOC 2 / GDPR / FERPA / ADA)
- Localization needs (`_kernel/standards.md` § ADA + `rules/i18n-by-demographics.md`)

## Decision log
{Every architectural decision + rationale + alternatives considered}
```

## Question discipline

- Before code, scan brief for gaps. Use `AskUserQuestion` ONLY for genuinely unresolvable items (e.g., bilingual-staff confirmation, NAP verification, license number).
- Per `brian-preferences.md`: pick ONE answer when inferable, never offer options.
- Proceed on reversible details within scope. Leave missing approvals and unverified business claims open.

## What this skill produces

- `PROJECT_BRIEF.md` — committed
- `_org_type.json` — input to skill 05 (stack) + skill 09 (brand) + skill 16 (site mode)
- `_brief_summary.txt` — 100-word digest for downstream agents

## Prompt Hydration handoff

Consume the stage-1 artifact from `bin/prompt-hydrator.ts`; do not reimplement hydration here. Derive `PROJECT_BRIEF.md` from `intendedOutcome`, applicable `coverageMatrix` rows, `assumptionLedger`, and current `researchReceipts`. Preserve their evidence IDs and unresolved gaps. Focused changes do not load this skill unless the router identifies a genuine brief change. Material work continues through `rules/evidence-gated-autonomous-orchestration.md`; shared UI ownership follows `rules/theme-tools-skill-integration.md`.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Resolve shared ownership through this skill's entry in `config/theme-tools-skill-map.json`; detailed procedure remains canonical in `rules/theme-tools-skill-integration.md`.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
