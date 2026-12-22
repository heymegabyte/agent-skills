---
last_reviewed: 2026-12-21
superseded_by: null
name: "documentation-as-code"
priority: 2
pack: "core"
triggers:
  - "architecture"
  - "adr"
  - "decision"
  - "docs"
  - "jsdoc"
  - "migration guide"
---

# Documentation as Code

- Docs live in the repo alongside the code they describe.
- Doc changes ship in the **same commit** as the code change — never a follow-up commit.
- Remove obsolete usage instructions in the same commit. Preserve superseded decisions, release history and migration guidance for supported clients.

## Required artifacts

- **`ARCHITECTURE.md`** at repo root — system shape, data flow, CF Worker topology, D1 schema overview.
- **`docs/decisions/NNNN-title.md`** (ADR) for every one-way door decision.
- **JSDoc** on every exported function, class, and type — use tags that match its contract.
- **`docs/migrations/NNN-title.md`** when a user-facing API contract changes.

## One-way door decisions (ADR required)

- DB schema changes affecting existing data (column type, normalization, FK structure)
- Auth provider selection or migration, including existing Clerk deployments
- Payment rail selection or change (Square vs Stripe)
- CF region/jurisdiction for D1 or R2 (EU vs US)
- Monolith Worker → multi-service architecture
- New ORM adoption or abandonment
- Any decision whose rollback requires a customer-facing migration or data transformation
- Two-way door decisions (easily reversed) → inline comment only, no ADR

## ADR format

See `reference/documentation-as-code.md` § ADR format for the full template. Naming: `docs/decisions/NNNN-title.md` — zero-pad to 4 digits, sequential, never reuse; write the ADR on the decision day.

## JSDoc on every exported symbol

See `reference/documentation-as-code.md` § JSDoc for a full annotated example. Describe intent and constraints. Document actual parameters with `@param`, results with `@returns`, observable errors with `@throws` and usage with `@example`. Do not invent parameters or return values for type aliases.

## ARCHITECTURE.md structure

See `reference/documentation-as-code.md` § ARCHITECTURE.md structure for the template (Overview · Workers topology · Data layer · Auth · Payment rails · Key design decisions).

## Folder layout

See `reference/documentation-as-code.md` § Folder layout for the tree (`ARCHITECTURE.md` at root; `docs/decisions/` + `docs/migrations/`).

When the repository generates `docs/ARCHITECTURE.md`, edit its inputs and run the generator and drift check. Preserve one canonical map.

Per [[repo-folder-hygiene]]: `docs/` holds canonical documents only — no scratch `_notes.md`, no brainstorm files, no `docs-old/`.

## Checklist

- Every one-way door decision: ADR in `docs/decisions/` before or same commit as implementation.
- Every exported symbol has JSDoc with applicable tags. Typecheck examples and verify local links.
- `ARCHITECTURE.md` updated when topology changes (new Worker, DO, D1 DB, KV namespace).
- ADR status updated when reversed or superseded — never left as `accepted` for a dead decision.
- Deleted feature: mark the ADR deprecated or link its successor; inline comments removed.

## Anti-patterns

- Exported function with no JSDoc
- ADR written weeks after the decision (Context and Alternatives become guesses)
- Code changed without updating the ADR
- Orphaned ADR for a deleted feature left as `accepted`

## See

- [[feature-module-architecture]] — colocate feature-level docs (README.md per feature folder)
- [[context-spillover]] — update sibling docs while context is loaded; don't defer
- [[prompt-as-training-signal]] — if a doc repeatedly gets questions, the doc is wrong; fix it
- [[repo-folder-hygiene]] — `docs/` must stay ≤10 items per subfolder; split by concern
