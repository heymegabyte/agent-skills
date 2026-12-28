---
last_reviewed: 2026-12-21
superseded_by: null
name: "subtraction-first"
priority: 2
pack: "core"
triggers:
  - "refactor"
  - "simplify"
  - "add feature"
---

# Subtraction-First

Check whether a simpler existing path can deliver the requested outcome before adding another implementation.

## The rule

- Trace the failing behavior to its source. Compare removal, configuration, extension and replacement against the same acceptance criteria.
- Search callers, exports, generated consumers, runtime configuration and migration history before concluding that code is unused.
- Prefer the smaller maintainable surface when behavior and safety are equivalent. Explain the concrete benefit when adding code or dependencies.
- Consolidate duplicate behavior under [one owner](one-canonical-seam.md). Preserve distinct contracts and required compatibility layers.

## When it fires

- For a feature request, verify that the current primitive covers the relevant permissions, data and user states before extending it.
- For a bug, reproduce the failure first. Check whether removing the faulty branch preserves the unaffected path.
- For a migration, move verified consumers, observe the result and retain a recovery path through the applicable deprecation window.

## Anti-patterns

- Never delete user data, unpublished work, required controls, tests or accessibility behavior to reduce line count.
- Absence of static references alone does not prove a path is unused. Record unresolved dynamic consumers.
- Verify the requested outcome and regression controls after simplification. Follow [compatibility guidance](backwards-compatibility-removal-cadence.md).
