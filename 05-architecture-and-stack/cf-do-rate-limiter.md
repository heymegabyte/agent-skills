---
name: "cf-do-rate-limiter"
priority: 2
pack: "architecture"
triggers:
  - "rate limit"
  - "rate limiter"
  - "sliding window"
  - "throttle"
  - "too many requests"
  - "429"
  - "abuse prevention"
  - "API rate"
  - "per-user limit"
paths:
  - "**/wrangler.{toml,jsonc}"
  - "**/middleware*"
  - "**/durable-objects/**"
  - "**/rate-limit*"
---

# CF DO Sliding-Window Rate Limiter

Use one SQLite Durable Object per authenticated tenant, principal and bounded operation. This example allows 30 searches per rolling minute. For approximate per-location throttling, evaluate the [Workers rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).

## Algorithm

Retain admitted timestamps in the interval `(now − 60,000 ms, now]`. Prune expired rows, check capacity and record admission in one synchronous transaction. Unlike a weighted two-window estimate, the first available slot follows directly from the oldest retained event.

## wrangler.toml

For a new class and migration history only. Export the class from the Worker entry point and generate binding types with `wrangler types`. For an existing deployment inspect [migration history](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) before changing class names or storage.

```toml
[[durable_objects.bindings]]
name = "RATE_LIMITER"
class_name = "RateLimiter"

[[migrations]]
tag = "v1"
new_sqlite_classes = ["RateLimiter"]
```

## Durable Object and Hono middleware

The authenticated middleware must populate the validated principal before this handler. Use Workers RPC with a supported compatibility date. Keep the namespace private to trusted callers.

```ts
import { DurableObject } from 'cloudflare:workers'
import { createMiddleware } from 'hono/factory'
import { z } from 'zod'

const limit = 30
const interval = 60_000
const identity = z.strictObject({
  tenantId: z.string().min(1).max(128),
  userId: z.string().min(1).max(128),
})

export class RateLimiter extends DurableObject {
  async take() {
    const storage = this.ctx.storage
    const sql = storage.sql
    return storage.transactionSync(() => {
      const now = Date.now()
      sql.exec("CREATE TABLE IF NOT EXISTS hits (at_ms INTEGER NOT NULL)")
      sql.exec("DELETE FROM hits WHERE at_ms <= ?", now - interval)
      const [row] = sql.exec<{ n: number, oldest: number | null }>(
        "SELECT COUNT(*) AS n, MIN(at_ms) AS oldest FROM hits"
      ).toArray()
      if (!row) throw new Error("Missing quota state")
      if (row.n >= limit) {
        if (row.oldest === null) throw new Error("Missing timestamp")
        return Math.max(1, Math.ceil((row.oldest + interval - now) / 1000))
      }
      sql.exec("INSERT INTO hits (at_ms) VALUES (?)", now)
      return 0
    })
  }
}

interface SearchEnv {
  Bindings: { RATE_LIMITER: DurableObjectNamespace<RateLimiter> }
  Variables: { principal: z.infer<typeof identity> }
}

export const limitSearch = createMiddleware<SearchEnv>(async (c, next) => {
  const parsed = identity.safeParse(c.get('principal'))
  if (!parsed.success) return c.json({ error: 'Unauthorized' }, 401)
  const { tenantId, userId } = parsed.data
  const key = JSON.stringify(['search-v1', tenantId, userId])
  let delay: number
  try {
    delay = z.number().int().nonnegative().parse(await c.env.RATE_LIMITER.getByName(key).take())
  } catch {
    return c.json({ error: 'Quota unavailable' }, 503, { 'Cache-Control': 'no-store' })
  }
  if (delay > 0) {
    return c.json({ error: 'Too many requests' }, 429, {
      'Retry-After': String(delay),
      'Cache-Control': 'no-store',
    })
  }
  await next()
})
```

## Route wiring and isolation

- Register `app.get('/api/search', authenticate, limitSearch, search)` after implementing session and tenant checks. Never trust a client-supplied subject, operation, limit or interval.
- Give email, generation and contact separate server policies. Start with 1 per 120 seconds, 5 per minute and 3 per hour respectively only if the product supports those limits. Use an independent method or class per policy.
- For anonymous routes require a trusted edge identity and separate namespace prefix. Consider shared networks and privacy. Reject missing identity rather than assigning everyone one key.
- Keep 429 responses out of caches. A retry delay is in seconds. A client can still lose the next available slot to another request.

## Storage and verification

- With an unchanged policy each object holds at most 30 timestamps. Idle rows remain until the next request. If a retention deadline applies, schedule a replay-safe cleanup alarm and rearm for remaining events.
- For high limits benchmark the scan and storage cost. Policy version changes can reset budgets. Plan migration before changing shard names.
- Test 31 simultaneous requests, timestamps at exactly 60 seconds, repeated denials, a second tenant, RPC failure and a downstream failure. An admitted attempt consumes quota even if the handler fails.
- See [SQLite transactions](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/), [429 semantics](https://www.rfc-editor.org/rfc/rfc6585.html#section-4), [agent state](cf-agents-do-pattern.md) and [Access](cf-zero-trust-access.md).
