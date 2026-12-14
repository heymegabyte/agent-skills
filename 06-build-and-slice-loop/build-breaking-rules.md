---
name: "06 build-breaking build+slice loop rules"
description: "Universal template-leverage gates: every build's slice loop MUST start from template.projectsites.dev clone (not from scratch), homepage-first vertical slicing, anti-placeholder enforcement (no lorem/TODO/gray-box), incremental visual checkpoints per slice, slice budget gate. Migrated from prompt-improvements brainstorm 2026-05-10."
metadata:
  version: "1.0.0"
  updated: "2026-05-10"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility:
  claude-code: ">=2.0.0"
  agentskills: ">=1.0.0"
---

# 06 — Build-Breaking Build + Slice Loop Rules

Initialized from prompt-improvements brainstorm 2026-05-10 — 8 template-leverage rules (#1-8) that bind every build's slice loop.

## Every build (***TEMPLATE LEVERAGE #1 — START FROM `template.projectsites.dev` CLONE — UNIVERSAL — BUILD-BREAKING***)

- Clone from R2 bucket `project-sites-template/` — NEVER scaffold via `npm create vite`.

### Template includes

- PWA shell (manifest + sw.js + offline.html)
- 9 favicon assets
- `_creativity_preamble.txt` + `_mission_preamble.txt`
- 4-layer CSS cascade
- Analytics auto-provisioning
- GTM + PostHog + Sentry + GA4 stubs wired
- Turnstile widget
- Resend stub
- Route metadata template
- JSON-LD generators

### Pipeline

1. Orchestrator boot
2. `wrangler r2 object get project-sites-template/dist.tar.gz` → extract
3. Site-specific overrides applied
4. Slice loop begins

### Validator

- `validate-template-origin.mjs` — assert `dist/.template-version` matches current `template.projectsites.dev` SHA AND ≥80% of template files preserved in slice 0

## Every build (***TEMPLATE LEVERAGE #2 — HOMEPAGE-FIRST VERTICAL SLICING — UNIVERSAL — BUILD-BREAKING***)

- Start slice loop with `/` before any secondary route; NEVER parallel-render all routes from prompt-zero.

### Slice order

- **Slice 0** — template clone + brand override
- **Slice 1** — homepage hero + nav + footer (deployable)
- **Slice 2** — homepage feature sections (deployable)
- **Slice 3** — `/about` route
- **Slice 4** — `/contact` route
- **Slice N** — remaining routes in priority order

Each slice ships independently — partial site beats full-site-broken.

### Validator

- `validate-homepage-first.mjs` — assert `_slice_log.json[0].route === "/"` AND homepage at HEAD-200 before any other route in build trace

## Every slice (***TEMPLATE LEVERAGE #3 — ANTI-PLACEHOLDER ENFORCEMENT — UNIVERSAL — BUILD-BREAKING***)

Every slice MUST ship zero placeholders:

- No `lorem ipsum`
- No `TODO`/`FIXME`/`XXX`
- No gray-box image fallbacks
- No `placeholder.com` URLs
- No `Coming Soon` labels
- No `[Your Name]` template strings
- No `https://example.com` references

### Validator

- `validate-anti-placeholder.mjs` — grep `dist/**/*.{html,css,js,json}` for `/lorem ipsum|TODO|FIXME|XXX|placeholder\.com|coming soon|\[your |\bexample\.com\b/i` — any match = slice FAIL

## Every slice (***TEMPLATE LEVERAGE #4 — INCREMENTAL DUAL-VISION CHECKPOINT — UNIVERSAL — BUILD-BREAKING — see ~/.claude/rules/visual-inspection.md***)

- Capture the slice at 375px and 1280px after its key content renders. Exercise controls and run axe before visual review.
- Follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md) for subscription review, independent hero and brand checks, and evidence.
- Record the slice, viewport, screenshot digest, reviewer, findings and score. Verify fixes with a fresh capture.
- Require at least 9/10 for release. After three rounds, unresolved defects or missing required reviews still block release.

## Every slice (***TEMPLATE LEVERAGE #5 — SLICE TIME BUDGET (10min HOMEPAGE / 5min ROUTE) — UNIVERSAL — BUILD-BREAKING***)

Budget limits:

- Homepage slice — ≤10min wall-clock
- Secondary-route slice — ≤5min
- Polish slice — ≤3min

Exceeding budget = cut scope, ship MVP slice, surface remainder as recommendation.

### Pipeline

1. Slice timer starts on slice begin
2. At budget-80% checkpoint, orchestrator forces scope-cut (drop optional sections, defer to next iteration)
3. At budget-100%, slice MUST ship deployable state

### Validator

- `validate-slice-budget.mjs` — assert every `_slice_log.json[i].duration_ms` ≤ budget for its type AND scope-cuts logged when triggered

## Every slice (***TEMPLATE LEVERAGE #6 — DEPLOYABLE-AT-EVERY-SLICE GATE — UNIVERSAL — BUILD-BREAKING***)

- Every slice MUST end deployable — no broken HTML, no JS console errors, no broken internal links.

### Pipeline

1. Slice complete → `wrangler deploy --env staging`
2. Playwright headless visits 6 breakpoints
3. Console-error count must be 0
4. Broken-link count must be 0
5. Failures roll back to previous slice

### Validator

- `validate-deployable-slice.mjs` — assert post-slice staging deploy returns 200 + console-errors === 0 + broken-links === 0 across all 6 breakpoints

## Every slice (***TEMPLATE LEVERAGE #7 — REAL CONTENT FROM RESEARCH ARTIFACTS — UNIVERSAL — BUILD-BREAKING***)

- Source all copy + media from build's pre-research artifacts (`_research.json`, `_corpus.json`, `_media_extraction.json`, `_brand.json`) — NEVER LLM-fabricated content.

### Pipeline

- Slice prompt receives `(slice_role, route, research_artifacts[]) → renders only with provided facts`
- LLM may rephrase + condense + structure, never invent
- Every quantitative claim (%, $, N, dates) MUST cite `_research.json.refId` per `~/.claude/rules/citations.md`

### Validator

- `validate-real-content.mjs` — assert every `<section data-slice="X">` has ≥1 cite into `_research.json` OR `_corpus.json` AND no quantitative claim ships uncited

## Every slice (***TEMPLATE LEVERAGE #8 — SLICE LOG AS BUILD-OUTPUT ARTIFACT — UNIVERSAL — BUILD-BREAKING***)

Every build MUST emit `_slice_log.json` capturing per-slice metadata:

```
{slice_id, route, role, started_at, ended_at, duration_ms,
 files_changed[], visual_score, console_errors[], broken_links[],
 scope_cuts[], cite_count, recommendations_emitted[]}
```

- Surfaced under `/admin/build-trace` post-deploy for owner inspection.

### Validator

- `validate-slice-log.mjs` — assert `_slice_log.json` exists + has entry per slice + all 12 fields populated
