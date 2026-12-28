---
last_reviewed: 2026-06-29
superseded_by: null
name: "one-way-two-way-doors"
priority: 2
pack: "core"
triggers:
  - "migrate"
  - "switch"
  - "replace"
  - "drop"
  - "delete column"
  - "rename"
  - "breaking change"
  - "auth provider"
  - "database engine"
  - "public api"
  - "architecture"
  - "one-way"
  - "two-way"
  - "reversible"
  - "irreversible"
---

# One-Way vs Two-Way Doors

Classify every architectural decision before implementation. Use the most consequential effect across code, data, external systems and customers.

## Two-way door (reversible within a sprint)

- Require a demonstrated recovery path within hours or days, no lasting user impact and no coordinated migration.
- Examples include an unused route or a disabled feature with a verified off path and no background writes.

## One-way door (painful or impossible to undo)

- Treat data loss risk, public commitments, identity migrations, jurisdiction changes and long or coordinated reversals as one-way.
- If the effect is unknown, keep it in this category until the owner demonstrates safe reversal.

## Decision protocol

- For two-way work, proceed within existing authority and record the verification and rollback path.
- For one-way work, write the five-minute self-argument before deciding. Record the decision, alternatives, strongest objection, evidence, confidence, affected parties, owner and stop conditions.
- Confirm approval covers the specific irreversible effects. Continue independent reversible preparation when approval is missing.
- Use the commit message or a durable decision record for changes larger than two files. See `reference/one-way-two-way-doors.md`.

## Common misclassifications

- A nullable column can remain unused after a code rollback. Dropping a populated column destroys values. Unique constraints require duplicate checks and compatible writers.
- Turning off a flag cannot undo an email, invoice or database mutation. Verify the disabled behavior and reconcile existing effects.
- Check storage contents, retention obligations and active references before removal. Treat public API changes as migrations until client compatibility is demonstrated.

## Confidence threshold

State confidence explicitly. Below 0.7 on a one-way decision, research further. A higher score cannot confer authority.

## Amplifiers

Under [[no-staging-doctrine]], qualify changes with isolated fixtures, phased exposure and live checks. Record rationale under [[drift-detection]].

## Anti-patterns

Never infer data recovery from source control, assume identity migrations are configuration-only or classify a change by file count alone.

## Cross-links

See [[autonomous-engineering]], [[data-residency-by-default]], [[blast-radius-minimization]] and [[fail-fast-build-fail-soft-prod]].
