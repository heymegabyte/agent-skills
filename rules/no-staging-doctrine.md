---
last_reviewed: 2026-10-06
superseded_by: null
name: "no-staging-doctrine"
priority: 1
pack: "core"
triggers: []
---

# No Staging Doctrine

Production is the only deployment target. Local fixtures and isolated test execution remain essential.

## The doctrine

- Build and test locally or on an approved independent runner. Require applicable release checks, recovery evidence and one release owner.
- Deploy the authorized revision, purge affected cache entries and verify the running version and real user outcome. Use isolated synthetic tenants and suppress external side effects.
- Exercise Playwright at six breakpoints across three browsers, accessibility checks and visual review. No routine freeze, staging promotion or release branch.

## Instant-rollback muscle (what makes this safe)

- Record commit, Worker version, timestamp, bindings, asset manifest and rollback target. Check compatibility before reverting code. A rollback leaves external state unchanged.
- For D1, confirm plan retention and a usable recovery point. Prefer forward repair. Require separate authorization for destructive restores and reconcile intervening writes.
- For R2, publish immutable object keys and retain prior manifests and objects. Verify old assets remain readable before switching references.
- Gate new functionality behind flags. Monitor errors and latency through gradual rollout, stop on regression and verify recovery on production.

## What survives this doctrine

Follow `[[verification-loop]]`, `[[feature-flags]]` and `[[autonomous-engineering]]`. Never charge customers, mutate customer records or send notifications as a verification shortcut.
