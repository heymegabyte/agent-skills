---
last_reviewed: 2026-12-21
superseded_by: null
name: "context-spillover"
priority: 2
pack: "core"
triggers:
  - "check adjacent files for the same issue"
  - "look for the same bug in related files"
---

# Context Spillover

When a change exposes a defect, inspect related consumers and sibling files for the same cause. Keep improvements within the authorized task.

## The principle

- Use imports, callers, shared fixtures and route families to bound the search. Check that each candidate actually shares the failing behavior.
- The 20% figure is a MINIMUM floor to always spend on adjacent cleanup, never a cap that defers a confident fix — effort/budget is not a stop (`[[effort-budget-not-a-stop-condition]]`). Required correctness and verification remain part of the original task.
- Keep a single owner for each change. Record evidence for larger independent improvements under [change ownership](openspec-change-ownership.md).

## The triple sweep

### 1. Aesthetics

- Check shared components for token drift, visible keyboard focus, accessible names, touch operation and reduced motion.
- Prefer visible labels and native semantics. Add ARIA only where needed and verify the resulting accessible name.
- Exercise related states using stable data and [end-to-end checks](e2e-testing.md). Compare deterministic screenshots in the same rendering environment.

### 2. Documentation

- Check public exports, examples, consumer instructions and generated references against the implementation.
- Update the canonical source first. Regenerate derived files and check a second run for unexpected changes.
- Keep client-specific advice scoped according to [agent neutrality](agent-neutrality.md).

### 3. Test coverage

- Reproduce the failure on the changed path. Check a sibling that shares the cause and an unaffected control.
- Judge coverage by behavior. Use role and label locators where possible and stable test IDs where they provide an explicit contract.
- Run the affected tests and relevant integration checks. Preserve evidence of skipped or unavailable checks.

## Concrete patterns

- For a shared helper, find callers and test old and new input shapes. Preserve supported contracts during migration.
- For an API change, check validation, permissions, error responses and client handling. Use isolated fixtures for writes.
- For a template, verify both source navigation and a fresh install. Reapply to a modified fixture to confirm project state survives.

## Cost discipline

- Fix small, proven adjacent defects during the change. Avoid unrelated rewrites, speculative dependencies and duplicate work.
- Record larger authorized findings with evidence, dependencies and acceptance. Continue the highest-value independent work within scope.
