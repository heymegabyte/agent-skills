---
last_reviewed: 2026-12-21
superseded_by: null
name: "state-is-the-enemy"
priority: 2
pack: "core"
triggers:
  - "worker state"
  - "cross-request leak"
  - "module-level let"
  - "module-scope let"
  - "module scope"
  - "in-memory"
  - "cache"
  - "singleton"
  - "global"
  - "durable object"
  - "stateful"
  - "rate limit"
  - "session"
  - "websocket"
paths:
  - "src/worker/**"
  - "workers/**"
  - "apps/*/src/worker/**"
---

# Worker state isolation

A [Worker isolate](https://developers.cloudflare.com/workers/reference/how-workers-works/) can handle overlapping requests and may be evicted at any time. Decide who owns each value, how long it must survive and what happens when a read is stale.

## Three failure modes

### Identity crosses requests

A module variable can change while the first request awaits I/O. Keep principals, request bodies, streams and trace IDs local to the invocation. Derive tenant scope from verified membership before constructing storage keys.

### A cached decision outlives its authority

[KV is eventually consistent](https://developers.cloudflare.com/kv/concepts/how-kv-works/). Updates and cached misses can remain stale for 60 seconds or longer. A publisher’s `expirationTtl` controls key lifetime. A reader’s `cacheTtl` controls caching. Neither guarantees a revocation deadline.

- Use a tenant-scoped key for optional presentation flags. Disable the optional behavior on a miss, malformed response or outage.
- Check permissions, emergency stops and session revocation against the authoritative service. Deny protected work if the decision is unavailable.
- Keep private responses out of shared caches. [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) entries are local to a data center.

### A counter splits across isolates

Each isolate can admit a full window independently. The [rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) suits approximate abuse control per location. A strict quota needs one authority for every path that consumes it.

- Route a verified tenant and subject tuple to one Durable Object per quota. Include the operation when limits differ.
- Check and increment in one conditional SQL write. An unrelated network await between read and write can interleave other work.
- Return 429 for exhausted quota. On storage failure, withhold admission and surface an availability error. Define retry and deduplication semantics before charging for an operation.

## Choose the owner

| State | Owner and recovery |
| --- | --- |
| Request context | Local variables or Hono request context. Release streams after use. |
| Session | Verify the cookie or token and consult authoritative revocation state when required. |
| Feature flags and tenant settings | Use KV for stale-tolerant display values. Read access policy from the authority. |
| Conversation history | Persist tenant-scoped records in D1. Coordinate concurrent edits per conversation if needed. |
| Strict counter or lease | Use one SQLite-backed Durable Object per key. Fence stale lease holders at the resource. |
| Shared WebSocket room | Use a Durable Object with hibernation. Restore connection metadata from attachments and durable records. |
| Files | Store objects in R2. Review public cache lifetime separately when replacing or removing a file. |

With [D1 read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/), use Sessions for sequential consistency and carry the bookmark across related requests. A new unconstrained session can start behind the primary.

## Recovery and review

- Share immutable configuration such as string constants. A `const` binding permits object mutation and freezing a Set still permits additions.
- Persist decisions before relying on them after restarts. [Hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) preserves sockets while discarding object memory.
- Use durable alarms for scheduled entity work. Make handlers idempotent because delivery can repeat.
- Test overlapping identities, stale reads, missing data, storage failures, restarts and both sides of the quota deadline.
- Observe denied admissions and unavailable decisions separately. Keep raw credentials and personal data out of traces.

Run `node --test tests/worker-state-routing.test.mjs` against the examples in `reference/state-is-the-enemy.md`. Check actual binding configuration, migrations, RPC and reconnect behavior in an isolated Worker environment before release.

## Related rules

- `[[hono-api]]` and `[[zod-everywhere]]` cover request context and input validation.
- `[[cloudflare-lock-in-is-leverage]]` covers service selection.
- `[[production-observability-default-on]]` and `[[fail-fast-build-fail-soft-prod]]` cover monitoring and failure handling.
