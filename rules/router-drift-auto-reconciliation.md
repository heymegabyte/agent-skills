---
last_reviewed: 2026-12-21
superseded_by: null
name: "router-drift-auto-reconciliation"
priority: 2
pack: "core"
triggers:
  - "router drift"
  - "orphan skill"
  - "router reconcile"
  - "_router.md out of date"
  - "skill not routed"
---

# Router Drift Auto-Reconciliation

Check routing whenever a skill moves, its triggers change or a submodule is added. Distinguish discovery by a client from selection by the shared router.

## Reference incident (2026-06-18)

The audit recorded 51 missing registrations and zero stale entries. It reported a local post-write hook. The repository does not ship that helper. Check the active client's configuration before relying on automation.

## Reconcile changes

1. Compare the changed skill and its frontmatter with the relevant router entries, submodule declarations and pack membership.
2. Check the intended prompt and a nearby prompt belonging to another skill. Add or adjust a routing fixture for the observed mismatch.
3. Correct the owning metadata. Regenerate affected mirrors with the repository generator after reviewing existing edits. Inspect the diff for unrelated changes.
4. Follow `reference/router-drift-auto-reconciliation.md` in the checkout. Record any remaining gaps separately from passing checks.

## Automation boundaries

- A post-write hook may schedule checks. Batch related edits, avoid recursive writes and surface failed checks with their exit status.
- Run the checks after changes from outside the client too. Confirm discovery in each target client before claiming installation.
- See [[bash-matcher-guardrails]] for tool selection and [[agent-resilience-discipline]] for interrupted edits.
