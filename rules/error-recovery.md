---
last_reviewed: 2026-12-12
superseded_by: null
name: "error-recovery"
priority: 2
pack: "core"
triggers:
  - "error"
  - "exception"
  - "rollback"
  - "deploy fail"
---

# Error Recovery

Classify the failure and check whether the operation already took effect before retrying it.

## Failure classification

- For retryable reads only, allow at most three total attempts within the deadline. Respect Retry-After, add jitter and check SDK retries first.
- For deterministic failures, correct the input, binding or code first. For an outage, verify service status and the fallback’s permissions.
- Stop affected work on cancellation or denied authority. Continue independent work within scope.

## Recover uncertain writes and runs

- A timeout or lost response after a write leaves the outcome unknown. Query
  the authoritative service with the original tenant, operation identity and
  idempotency key. Reuse a verified receipt. Retry with the same key only
  after the operation is proven absent or the service guarantees deduplication
  for the original key and scope. If neither condition holds, retain the
  ownership fence and record the evidence needed to resume.

- An expired controller lease or a closed SSH connection does not prove that
  a remote process exited. Require a trusted worker receipt bound to the
  tenant, run, lease, host boot and process birth identity. Verify new work
  could no longer enter that scope and the owned scope drained. A shared
  endpoint or workspace path cannot establish run ownership.

- Before resuming interrupted Git work, verify the recovered HEAD, staged
  changes, unstaged changes and untracked files. Recover into an isolated
  workspace. Compare artifact digests and preserve concurrent work before
  releasing the original reservation or opening a replacement run.

## Self-heal protocol

- Contain impact under the authorized incident procedure. Capture the revision, symptoms and redacted diagnostic context.
- Check `CONVENTIONS.md`, reproduce the failure, test one hypothesis and verify the user outcome after repair.
- After three failed fixes, reassess architecture and escalate with evidence, ownership and a safe restart point.

## Never

- Never repeat deterministic failures unchanged, bypass checks with force options, suppress errors or ignore type errors.
- Never paste raw traces, credentials or request bodies into public logs or support channels.

## Deploy failure

- Read the actual deployment state before retrying. Halt promotion on regressions. Confirm the release lease and compatible rollback version.
- Use an authorized [Workers rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) only after checking bindings, data and migrations.
- Verify the resulting live version, critical journeys and recovery metrics. Gradual traffic shifting alone cannot detect regressions.

## D1 recovery

- Check the database ID, plan-specific [Time Travel window](https://developers.cloudflare.com/d1/reference/time-travel/) and target bookmark. Preserve subsequent writes before any restore.
- Require recovery authority, a write fence and a reconciliation plan. Validate integrity, tenant isolation and post-restore changes before reopening traffic.

- A failing D1 batch rolls back the transaction. Check rejected calls and results. Reconcile ambiguous delivery before replaying a write.

- For replica reads, preserve the session bookmark across requests. Use `first-primary` when the first query requires primary freshness.

## Workers errors

- Check plan and configured CPU limits. Profile CPU work, split large jobs and stream large bodies. `waitUntil()` grants no extra CPU budget.
- Check deployed bindings and environment names. Enforce WebSocket payload limits and reject oversized input.

- Catch rejected promises and return a safe response. Never expose an unprotected origin after a failed authorization check.

## Durable Objects

- Make alarm handlers idempotent. Persist progress, track retry exhaustion and check the object’s tenant scope before recovery.

- Verify namespace and stable object name before obtaining a stub. Check actual storage limits before sharding.

## MCP limits + priority

- Prefer the dedicated connector. Use a permitted API or native workflow only within the same authorization.
- Check provider-specific quota headers and current service health. For expired credentials, use the configured authorization flow without exposing secrets.

## Sentry integration

- Use the project’s `@sentry/cloudflare` wrapper. Attach release, worker, route template and sanitized breadcrumbs. Check ingestion with a synthetic error and avoid duplicate captures.

## Cache misses (Anthropic prompt cache)

- Below the local 70% hit-rate target, verify eligible token counts, model support, cache duration, breakpoint placement and observed usage.
- Keep stable instructions before dynamic content. Separate cache writes, cache reads and uncached tokens.

## Folded from Superpowers — systematic-debugging

Adapted from [Superpowers](https://github.com/obra/superpowers/blob/main/skills/systematic-debugging/SKILL.md) by Jesse Vincent, MIT.

- Trace from symptom to original input. Gather sanitized evidence at boundaries, change one variable and test a failing case before repair.
- Wait on observable conditions with a deadline. Reserve fixed intervals for testing time-based behavior.
- Add boundary checks and verify the original failure and a healthy control. See `reference/error-recovery.md`.
