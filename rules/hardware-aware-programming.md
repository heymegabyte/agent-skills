---
last_reviewed: 2026-10-04
superseded_by: null
name: "hardware-aware-programming"
priority: 2
pack: "backend"
triggers:
  - "fetch"
  - "d1"
  - "kv"
  - "r2"
  - "waitUntil"
  - "cache"
  - "cold start"
paths:
  - "concern:cloudflare-workers"
  - "concern:hono-stack"
---

# Hardware-Aware Programming

Every I/O call must justify its existence. Profile the actual Worker before optimizing. For each I/O operation check whether caching, batching or request-local reuse preserves correctness and access boundaries.

## D1 and KV

- Reuse validated results within the request only when identity, authorization and freshness match. Invalidate after mutations.
- KV is eventually consistent. Prefer authoritative reads for permissions, emergency stops, billing, private profiles and read-after-write requirements.
- Batch compatible D1 statements with bound parameters when their ordering, transaction semantics and limits fit. Test failure and rollback.

## R2 and HTTP caching

- Cache only explicitly public, reusable responses with safe cache keys. Account for host, path, query, version and representation.
- Reserve long immutable lifetimes for content-addressed assets. Check invalidation behavior and the Cache API’s data center locality.
- Bypass shared caching for authenticated responses, personalized data and cookies. Verify isolation using distinct tenants and sessions.

## Request-local deduplication

- Share only equivalent safe reads. Include method, identity, headers and query semantics. Separate incompatible timeouts and cancellation ownership.
- Never return one consumed response body to multiple readers. Prefer bounded immutable parsed data. Avoid buffering unbounded streams via cloning.
- For AI work, include model, parameters, instructions, tools, authorization and privacy scope. Skip deduplication for fresh samples and side effects.
- Inspect the examples in [the implementation reference](../reference/hardware-aware-programming.md) against these constraints before reuse.
  User-ID-only caching, URL-only request keys and unconditional telemetry are unsuitable defaults.

## Background work

- Use `ctx.waitUntil()` for bounded optional tasks after consent checks. Handle rejection and verify downstream ingestion separately.
- Persist critical work before acknowledging it. Use durable queues or workflows with idempotent consumers, retry budgets and recovery evidence.

## Cold-start budget

- Check [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) for the actual plan and trigger. Measure startup, CPU, memory, subrequests and wall time separately.
- Reuse immutable code and configuration. Never share request-specific data across invocations. Generate binding types with `wrangler types` and validate runtime input.
- Compare cold and warm latency, hit rate, workload cost and failure behavior. Keep the simpler implementation if measurements show no justified benefit.

See [[fetch-defaults]], [[prompt-cache]], [[cloudflare-lock-in-is-leverage]] and [[hono-api]].
