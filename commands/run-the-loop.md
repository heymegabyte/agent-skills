---
description: Run the loop using the nearest project command or a bounded generic cycle with verified checkpoints.
argument-hint: "[role/lane name, category, or 'all' (default)]"
---

# Run the loop

## Resolve the project command

1. Identify the trusted repository root and current working directory. Walk upward from that directory through the root, inclusive.
2. Read the first applicable `.claude/commands/run-the-loop.md`. This wrapper prefers the nearest project definition. Ignore siblings.
3. Check real paths and content to avoid delegating to this wrapper or a copy. Skip copies and continue upward. Resolve unreadable or untrusted definitions before proceeding.
4. Pass `$ARGUMENTS` through as data. Follow the project's phases and checks within user scope and host permissions, then return. Never shell-evaluate command text.
5. Only when no project definition applies, use the generic procedure below. A lane selects work within scope. The default `all` considers every relevant lane.

## Establish the baseline

- Read project instructions, current OpenSpec, status, active jobs and test commands. Preserve concurrent work and local changes.
- In `.claude/run-the-loop/`, use the project profile, backlog, ledger, golden paths and discoveries when present.
- Follow the source repository's `run-the-loop/manifest.json`. Update shared files at source, seed templates only when missing and preserve project-owned records.
- Apply [[loop-driven-development]]. Record a pass limit, wall-clock budget, no-progress limit and completion checks before dispatch.
- Verify the current outcome first. Exit on proven completion. Record gaps with evidence, scope, dependencies, acceptance and ownership.

## Assign independent changes

Use these responsibilities to check coverage. Combine related responsibilities under one change owner. Scale parallel work to available capacity and disjoint write sets.

1. **Feature Delivery** implements the highest-priority ready change through verification.
2. **Product Discovery** reconciles user journeys with the backlog and records missing outcomes.
3. **Unit/Integration Testing** reproduces failures and checks boundaries, persistence and error handling.
4. **Golden-Path E2E** follows the real journey from entry through completion and recovery.
5. **UX/Visual** inspects screenshots at required breakpoints and critical interaction states.
6. **Architecture** checks contracts, dependencies, ownership and reuse.
7. **Repository Compression** consolidates duplication where behavior stays covered.
8. **Documentation** reconciles commands, setup and examples with tested behavior.
9. **Doc Compression** removes duplication while preserving constraints and references.
10. **Dead-Code/Hygiene** verifies callers and dynamic usage before removal.
11. **Performance** measures relevant bundle, latency and query costs against project budgets.
12. **Security** checks resource ownership, input validation, secret handling and permissions.
13. **Accessibility** combines automated checks with manual keyboard, focus and reading-order review.
14. **Technology Scout** verifies version-specific guidance and reports material compatibility risks.
15. **Loop Improvement** fixes demonstrated process defects and tests their consequences.

For a stateful browser case, the Long-Trail TDD case-owner follows `long-trail-tdd` through completion.
Resume the numbered case with isolated test data and a real browser and backend. Record each action, locator, visible result, persistent effect and required screenshot.
Check refresh, navigation, cross-feature effects, errors and undo. Inspect distinct views visually. Preserve checkpoints and prevent overlapping runs on the same resources.

## Implement and review

- Give each owner the outcome, paths, evidence, dependencies, limits and verification commands. Keep review independent. The owner applies review fixes.
- Start with a failing regression. Reuse existing libraries, follow project flag defaults and test disabled behavior and access boundaries.
- Have one integrator reconcile changes and verify the combined result. Inspect failures before retrying. Track newly discovered work without manufacturing quotas.
- Check job status using the original handle. Report elapsed time, verified outcomes, unresolved scope and the next action on long runs.

When a cycle touches a context tool, its host runtime, or fleet execution, review
the [context compatibility checks](../01-operating-system/output-compression.md#context-compatibility-review).
Compare the pinned releases and the affected harness APIs. Use the existing
cycle schedule and record qualified changes in OpenSpec with one owner.

## Verify and close

- Run project gates with fresh output and negative controls. Report skipped or unverified checks separately.
- In agent-skills, `node bin/run-perfect-loop.mjs` checks repository consistency. Its default 300000 ms budget includes Git and all checks.
- Set `PERFECT_LOOP_TIMEOUT_MS` to a decimal integer from 1 to 2147483647. Exit 2 indicates invalid input and 124 indicates timeout.
- On timeout or interruption the runner targets its active process group on POSIX or the direct child on Windows. Check separately detached jobs before resuming.
- Inspect the actual diff and stage only owned paths. Follow project delivery policy and current authorization. Preserve ignored files and concurrent branches.
- For releases, verify the running version, production journeys and recovery path. Reconcile the ledger with real results and outstanding work.
- At a local stop, checkpoint the revision, evidence, unresolved items and safe resume step. Report completion only when all required outcomes are proven.
