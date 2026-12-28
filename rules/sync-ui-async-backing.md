---
last_reviewed: 2026-12-21
superseded_by: null
name: "sync-ui-async-backing"
priority: 2
pack: "core"
triggers:
  - "optimistic"
  - "waitUntil"
  - "ctx.waitUntil"
  - "idempotency"
  - "async backing"
  - "queue"
  - "optimistic update"
paths:
  - "src/worker/**"
  - "src/web/**"
  - "apps/**"
  - "worker/**"
---

# Sync UI, Async Backing

The backing store catches up asynchronously after durable acceptance. Acknowledge the click locally. Show “Saving” while work is in flight and “Saved” only after confirmation. See `reference/sync-ui-async-backing.md` for an executable create-note example.

## Accept and confirm

1. Authenticate, authorize and validate the request. Require a stable operation key before the first attempt.
2. Await the required write. For asynchronous processing, commit recoverable work before returning [202 Accepted](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/202). Provide a scoped status lookup or replay contract.
3. Return a completion response only after the intended effect commits. If storage times out, surface uncertainty and reconcile the same operation. See [[fail-fast-build-fail-soft-prod]].

## Idempotency and retries

- Scope keys by tenant, actor and operation. Bind each key to the normalized request. Reject a conflicting payload with 409 and retain deduplication state through the retry window.
- Prefer one atomic local transaction for the effect and its result. Across systems use durable dispatch, provider idempotency where supported and reconciliation after ambiguous failures.
- [Cloudflare Queues](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) can deliver more than once. Acknowledge completed work individually. Bound retries and monitor dead letters and unresolved operations.

## Deferred work

- Use [waitUntil](https://developers.cloudflare.com/workers/runtime-apis/context/) for best-effort work such as cache refresh. Its execution window is bounded and it provides no durable retries.
- Await required queue sends or persist an outbox with a recovery dispatcher. Review [runtime limits](https://developers.cloudflare.com/workers/platform/limits/) for the actual plan and invocation type.

## UI reconciliation

- Keep each optimistic edit distinct. Reconcile only its own entry. A whole-list rollback can erase newer successful changes.
- Inspect HTTP status and response shape. Preserve drafts through outages, expose retry and stop polling after a bounded interval with a visible unresolved state.
- Payments, access changes and destructive actions require explicit authority and verified results. Keep the existing state or show pending until the server confirms the outcome.
