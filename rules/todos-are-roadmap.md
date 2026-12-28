---
last_reviewed: 2026-12-21
superseded_by: null
name: "todos-are-roadmap"
priority: 2
pack: "core"
triggers:
  - "todo"
  - "triage FIXME comments"
  - "sweep the project backlog"
---

# TODOs Are Roadmap

Use source comments for future work near the relevant code. Keep the project roadmap in `TODO.md` where useful. Preserve the owner's explicit preference allowing both.

## What's allowed

- **`// TODO: ...` in source** — marking future work an agent or Brian will return to. Annotate with the issue/feature scope when known: `// TODO(feature-flags-v3): unify with admin overrides`. Date-stamp when useful: `// TODO(2026-Q3): replace once X lands`.
- **`// FIXME: ...`** — marking a known bug or workaround. Pair with a brief WHY: `// FIXME: guard the empty batch until the caller filters it`.
- **`// XXX: ...`** — marking surprising/hairy code that needs a second look. Same rules.
- **`TODO.md` at repo root** — lightweight roadmap. Bullet list of next-up work, ordered by priority. Companion to (not replacement for) `PORTFOLIO.md`, `CHANGELOG.md`, the Idea Engine, `supreme-polish` punch lists.
- **Per-feature `TODO.md`** under `libs/features/<slug>/TODO.md` — module-scoped backlog. Link the relevant change or issue when available.

## Keep future work actionable

- Record the remaining outcome, reason, owner or tracking reference and a verifiable completion condition.
- Keep an invariant in a normal explanatory comment. Reserve task markers for actions someone can complete.
- Search tracked files with `git grep -nE 'TODO|FIXME|XXX' -- src/` where that directory exists. Review untracked edits separately.
- Avoid credentials, customer details and private prompts in comments and issue text.

## What's STILL banned (the existing rules stand)

- **TODOs in shipped user-visible strings** per `copy-writing` § Production-review copy gate. `<button>TODO: confirm copy</button>` ships → build fail. Source comments are fine; rendered output is not.
- **`TODO: fix the migration before deploy`** as a substitute for actually fixing critical-path work per `verification-loop`. If the gate requires it green, "TODO" doesn't pass the gate.
- **TODOs as architecture drift** per `drift-detection` § immediacy rule. Architecture drift gets fixed in-turn — "TODO: fix the missing manifest" is unacceptable, drift fixes ship NOW. This rule and `drift-detection` are complementary: drift-class TODOs ship-in-turn, future-real-work TODOs persist as roadmap.

## Sweep cadence (so TODOs stay roadmap, not rot)

- **Every supreme-polish run** per `supreme-polish` greps `TODO|FIXME|XXX` and triages each: ship-now / surface-in-Recs / re-annotate with target / delete if stale.
- **Every drift-detection run** per `drift-detection` flags TODOs in feature-module surfaces as drift candidates (not auto-removal, just review-prompting).
- **Brian's per-project sweep** during context-loading: a quick `rg TODO` to refresh on what's outstanding. Compare findings with the current change and remove stale markers only after checking the underlying work.
