# Worker state isolation

Apply `rules/state-is-the-enemy.md` when choosing the owner and lifetime of mutable data.

## Request context

A Worker isolate can serve overlapping requests. A global variable can change across an await, and another isolate has a different copy.

```typescript
// Unsafe in a Worker module
let currentUser = '';
async function unsafe(userId: string, wait: Promise<void>) {
  currentUser = userId;
  await wait;
  return currentUser;
}

// Keep identity local to the invocation
async function safe(userId: string, wait: Promise<void>) {
  await wait;
  return userId;
}
```

Use authenticated identity. Keep request objects and streams within their invocation. A local increment can be synchronous and still be useless as a distributed counter.

## Cache isolation

A module-level `Map<string, boolean>` keyed only by flag name can mix tenants and retain stale values indefinitely. For noncritical presentation preferences, write tenant-scoped entries from a controlled publisher and use a safe default on a miss.

```typescript
function preferenceKey(tenant: string, key: string) {
  return JSON.stringify(['presentation-v1', tenant, key]);
}

async function preference(kv: KVNamespace, tenant: string, key: string) {
  const scopedKey = preferenceKey(tenant, key);
  try {
    return (await kv.get(scopedKey, 'json')) === true;
  } catch {
    // Keep optional presentation disabled on read or JSON failure.
    return false;
  }
}
```

- Derive tenant scope from verified membership. Use the same key function for writes. A publisher can set `expirationTtl` to 60 seconds. A reader’s `cacheTtl` controls caching separately.
- KV changes and cached misses can take longer than 60 seconds to propagate. Track read failures without logging identities. Avoid concurrent read-through writes for a hot key.
- Do not rely on this cache for authorization, strict quotas or emergency revocation. Use the authoritative server-side gate and verify the transition.

## Per-identity limiter

An isolate-local counter can grant the full allowance several times. Route every request for the same quota to one SQLite-backed Durable Object. This fixed-window example admits 100 attempts in 60 seconds from the first admission.

```typescript
import { DurableObject } from 'cloudflare:workers';

export class RateLimiter extends DurableObject {
  take(): boolean {
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS quota (id INTEGER PRIMARY KEY, used INTEGER, until_ms INTEGER)');
    const now = Date.now();
    const rows = sql.exec(
      `INSERT INTO quota VALUES (1, 1, ?)
       ON CONFLICT(id) DO UPDATE SET
         used = CASE WHEN until_ms <= ? THEN 1 ELSE used + 1 END,
         until_ms = CASE WHEN until_ms <= ? THEN excluded.until_ms ELSE until_ms END
       WHERE until_ms <= ? OR used < 100
       RETURNING used`,
      now + 60_000, now, now, now,
    ).toArray();
    return rows.length === 1;
  }
}
```

- Configure the binding and SQLite migration. Call `await env.RATE_LIMITER.getByName(JSON.stringify([tenantId, userId])).take()` with trusted, stable IDs.
- A denied request returns HTTP 429. A failed storage or RPC call is an availability error. Keep the protected operation closed until a decision is available.
- The single write covers checking, resetting and incrementing. Verify restart persistence, independent identities, request 101 and the exact reset boundary. Fixed windows allow bursts around a reset.

## Immutable configuration

```typescript
const origins = Object.freeze(['https://app.example.org', 'https://example.org']);
const apiVersion = 'v2';
```

Freezing an array of strings protects its entries. Freezing a Set still permits `add()`. A const binding alone does not freeze an object or its nested values.

See [Worker execution](https://developers.cloudflare.com/workers/reference/how-workers-works/), [KV consistency](https://developers.cloudflare.com/kv/concepts/how-kv-works/) and [Durable Object SQL](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/).
