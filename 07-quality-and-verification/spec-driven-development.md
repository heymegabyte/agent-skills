---
name: "spec-driven-development"
description: "Use OpenSpec acceptance criteria, failing tests, bounded implementation and verified release evidence."
updated: "2026-12-21"
---

# Spec-Driven Development

## Define the outcome

Use the repository's OpenSpec change before material work. Keep one owner, dependencies, explicit scope and acceptance criteria in the change. Avoid duplicate checklists.

- Link each requirement to an observable outcome, affected route or API, expected failure and test. Include denial, recovery and empty states.
- Define required evidence for the candidate and running release separately. A useful criterion names what would disprove success.

## Write failing tests first

For a donation flow, test a declined payment in an isolated Stripe sandbox. Confirm test credentials, synthetic recipients and disabled external fulfillment. Verify no donation is recorded as paid and retry remains available. Exercise success separately and verify exactly one receipt.

Never submit a real charge to test deploy readiness. Live checks verify the intended running release and safe read-only behavior. Record missing evidence if isolation is unavailable.

## Build and verify

1. Reproduce the failure on the original revision. Implement the smallest coherent slice and rerun the same test, regressions and negative controls.
2. Use unit and contract tests for boundaries. Start browser journeys at the homepage with isolated fixtures. Keep independent tests parallel-safe. Measure runtime separately from correctness.
3. Check each required state using the [visual inspection loop](visual-inspection-loop.md). Keep [Stagehand discovery](stagehand-ai-testing.md) separate from deterministic assertions.
4. Respect review and publication gates. Verify the running revision after authorized deployment and rerun applicable user journeys.

## Persist progress

- Record requirement IDs, tested revision, evidence, blockers and next action in the change. At 60% context, checkpoint in `progress.md` and reconcile the current tree before resuming.
- Keep ownership explicit at handoff. Protect unrelated edits. Recheck claims invalidated by subsequent changes.
- Capture justified improvements with acceptance criteria. Apply authorized changes, retest and record dispositions. Stop on a verified blocker or a user stop request.
- Close only with evidence covering all requirements and required reviews. A green subset leaves the rest open.
