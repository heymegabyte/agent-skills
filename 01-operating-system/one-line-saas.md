---
name: "one-line-saas"
description: "Hydrate one-line complete-product requests, recursively research expected workflows, generate traceable OpenSpec, implement, browser-verify, and close gaps."
version: "3.0.0"
updated: "2026-11-15"
---

# One-Line SaaS Execution Chain

For a short request implying a complete new product—especially a reference-product brief such as `clone Notion`—load `rules/greenfield-saas-prompt-hydration.md` and run `bin/prompt-hydrator.ts` before research, architecture or implementation.

## Required cascade

1. **Hydrate** — preserve the verbatim request; resolve instructions, active OpenSpec, current code/tests, dependencies, reusable theme.tools/install.doctor candidates, evidence, assumptions, conflicts and omissions.
2. **Research recursively** — generate focused prompts by capability, persona, screen, lifecycle, integration and failure/recovery; require each result to identify missed workflows and follow-ups; record source, edition and observed/inferred status.
3. **Specify at workflow resolution** — deduplicate one owned inventory and produce OpenSpec requirements/scenarios with goal-to-verification traceability.
4. **Implement dependency-ordered vertical slices** — derive failing golden-path and recovery tests first; use the real backend and permission model.
5. **Browser verify and close gaps** — exercise journeys through UI/API, reload persistence and cross-role effects; audit every route/control; amend the owning spec and continue until evidence or a precise blocker exists.

Use `--format json` for adapters, `--format explain` for why evidence was included or omitted, and `--openspec-out` for an explicit generated change. Narrow fixes and explicitly scoped prototypes remain on the focused-change route.

The canonical workflow is the hydrator artifact and `rules/greenfield-saas-prompt-hydration.md`; do not substitute a fixed agent count, fabricated research, or a landing-page-only build.
