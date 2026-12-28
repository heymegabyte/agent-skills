---
last_reviewed: 2026-06-29
superseded_by: null
name: "blast-radius-minimization"
priority: 2
pack: "core"
triggers:
  - "blast radius"
  - "canary"
  - "gradual rollout"
  - "progressive rollout"
  - "tenant isolation"
  - "schema migration"
  - "backward compatible"
  - "rollback"
  - "how many users"
  - "if this broke prod"
paths:
  - "src/worker/**"
  - "workers/**"
  - "drizzle/**"
  - "migrations/**"
  - "wrangler.toml"
  - "wrangler.jsonc"
---

# Blast Radius Minimization

Identify who could be affected by a failed change and limit the initial rollout to a recoverable scope.

## The "5-minute thought experiment"

Limit each change to the minimum surface that can possibly fail. Before merging, estimate affected users and tenants during the first five minutes. Include shared storage, background jobs, irreversible messages and external effects.

- Record the affected cohort, owner, exposure limit, signals, stop threshold and recovery path.
- Hold broad or unknown exposure until containment and authority are established. A disabled UI cannot contain a shared migration.

## Feature-flag isolation (first line of defense)

- Start new features at `enabled=0, rollout_percent=0, stage='experimental'`. Verify the off path, explicit test cohort and failure fallback.
- Follow [[feature-flags]] for stage percentages and minimum observation periods. Confirm effective targeting across caches, workers and asynchronous consumers.

## Canary deployments via Workers gradual rollout

- Check [Workers gradual deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/) compatibility. Use the approved 1% → 10% → 100% version ramp where supported.
- Compare canary and control error rates, latency and user outcomes over representative traffic. Hold on missing signals, regressions or [[error-budget]] violations.
- Request share differs from distinct user exposure. Track actual cohorts and keep versions mutually compatible. Verify any automated rollback before relying on it.

## Multi-tenant isolation: DO-per-tenant

- Authenticate the caller and verify membership before deriving a stable tenant-scoped object name. Validate ownership inside the service and isolate shared caches and queues.
- Test that one tenant cannot read or mutate another’s data. Fence affected writes and use the verified application recovery path. Never assume a generic object reset command exists.

## Schema migrations: backward-additive only

1. Add compatible fields and verify the old version still works. Observe for at least one hour.
2. Deploy compatible readers and writers. Backfill in resumable batches, reconcile counts and compare reads before switching.
3. Retire old fields only after 30 days of verified zero use, a dependency review, tested recovery and authority for destructive work.

## Rollback-first deployment culture

- Identify the prior version and check binding, schema and storage compatibility before release. Test the rollback guard with a rejected deployment.
- A Worker rollback leaves persistent effects in place. Use [[error-recovery]] for uncertain operations and database recovery.
- Verify the live revision, critical journeys and data integrity after recovery. Record unresolved side effects.

## Anti-patterns

Avoid unobserved rollout jumps, shared mutable tenant state, destructive cleanup during expansion and treating a Git revert as a production recovery.

## Cross-links

Review `reference/blast-radius-minimization.md` examples against the active deployment contract. See [[autonomous-engineering]], [[no-staging-doctrine]], [[cf-agents-do-pattern]] and [[drizzle-orm-and-migrations]].
