---
name: "API Design and Documentation"
description: "Define Hono routes, response envelopes, indexed cursor pagination and API retirement. Verify the wire contract against generated documentation."
updated: "2026-12-14"
---

# API design and documentation

## Response contract

- Return `{ data }` for one resource and `{ data, hasMore, cursor? }` for collections. Only include a cursor when another page exists.
- Represent a failure as `{ error: string, code?: string, details?: unknown }`. Give clients a stable code. Restrict details to approved public fields.
- Return 200 for a representation, 201 for a completed creation and 202 for accepted work awaiting completion. A 204 response has no body.
- Use 400 for malformed input, 415 for unsupported media and 422 for a well-formed request the operation cannot process. Document each route's actual choices.
- Use 401 with the appropriate challenge, 403 for a denied operation, 404 for absence, 405 with `Allow` for a recognized unsupported method and 409 for state conflicts.
- Use 429 for exceeded limits. Supply `Retry-After` when the wait is known. Reserve 500 for unexpected failures and 503 for temporary unavailability.

## Route composition

- Chain inline handlers and export `type AppType = typeof routes` from the accumulated route value. Use `hc<AppType>(origin)` for a same-project HTTP client. Check `res.ok` and narrow by status before consuming JSON.
- Register middleware before affected routes. Set request IDs, structured logging and response headers globally. Configure route-group CORS before protected operations.
- Mount completed subrouters once. A router mounted at `/api/v1` defines relative paths such as `/items`. Register parent error and fallback handlers on the application serving requests.
- Use `createFactory()` for shared middleware types when needed. Validate parameters, query, headers and applicable bodies at the boundary and returned data before serialization.
- Set explicit statuses on `c.json`. Document middleware and error responses separately. Client inference from chained handlers can omit global errors.
- Keep `GET /health` compatible where deployed. Verify the project's `/api/health` release probe separately. Expose the running release identifier, status and timestamp without private environment data.

## Indexed cursor pagination

This example uses one ascending numeric key in a fixed workspace. The cursor is a transparent position within the collection. The server derives the workspace from the approved request context. For filterable lists, bind the continuation to the same filters and sort or reject it.

```sql
CREATE TABLE items (
  id INTEGER PRIMARY KEY AUTOINCREMENT CHECK (id BETWEEN 1 AND 9007199254740991),
  workspace TEXT NOT NULL,
  name TEXT NOT NULL,
  UNIQUE (workspace, name)
) STRICT;
CREATE INDEX items_by_workspace ON items(workspace, id);
```

Save this module as `page.ts`. The reader accepts a parameterized statement and bound values. For an existing schema use the equivalent Drizzle query and verify its generated SQL.

```ts
export interface Item { id: number; name: string }
export interface ItemPage { data: Item[]; cursor?: string; hasMore: boolean }
export interface ReadRows {
  (sql: string, ...values: (string | number)[]): Promise<Item[]>;
}

export async function listPage(
  read: ReadRows, workspace: string, limit: number, cursor?: string,
): Promise<ItemPage> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RangeError('limit');
  if (cursor !== undefined && (typeof cursor !== 'string' || !/^[1-9][0-9]{0,15}$/.test(cursor)
    || !Number.isSafeInteger(Number(cursor)))) throw new RangeError('cursor');
  const rows = await read(
    'SELECT id, name FROM items WHERE workspace = ? AND id > ? ORDER BY id ASC LIMIT ?',
    workspace, Number(cursor ?? 0), limit + 1,
  );
  const data = rows.slice(0, limit);
  if (rows.length <= limit) return { data, hasMore: false };
  return { data, hasMore: true, cursor: String(data[data.length - 1]!.id) };
}

export function retirement(start: number, end: number) {
  if (![start, end].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 253402300799)
    || end < start) throw new RangeError('retirement dates');
  return {
    Deprecation: '@' + start,
    Sunset: new Date(end * 1000).toUTCString(),
    Link: '</api/v2/items>; rel="successor-version"',
  };
}
```

- In D1, a reader can return `(await db.prepare(sql).bind(...values).all<Item>()).results`. Validate the selected rows in the data adapter. The [OpenAPI example](openapi-generation.md) also validates the public response.
- Use `EXPLAIN QUERY PLAN` on representative data and measure rows read. An aligned index avoids scanning a growing offset. Cost still depends on the plan, filters and number of rows returned.
- For timestamps, add a unique tie-breaker and carry both values through the cursor, predicate, index and order. Decide how concurrent mutations affect subsequent pages. Freeze an export when snapshot consistency matters.

## Errors and middleware

- Handle schema failures in the validator hook. Map known exceptions to documented codes. Preserve required protocol headers when converting a response. Log unexpected errors with a request ID and return a generic message.
- Install `app.notFound()` for unmatched paths. Give protected routes an explicit cache policy and test normal, error and preflight responses.
- For cross-origin browser clients, approve origins, methods and headers explicitly. Expose only headers the client reads. Require an explicit origin when credentials are allowed.
- Set limits by operation cost and measured traffic. Put cheap admission checks first, then enforce account quotas after identity is available. Cloudflare's rate limiting binding is location-scoped and approximate. Keep billing counters separate.

## Webhook delivery

- Apply the provider's verifier to the unmodified request bytes and documented headers before parsing. Follow its timestamp and redelivery rules. A generic HMAC example cannot cover different provider formats.
- Validate the verified event schema, deduplicate using the provider's event identity and acknowledge only after durable acceptance. Exercise duplicates, delayed delivery and retry recovery with synthetic events.

## Versioning and release

- Keep both versions available for the agreed migration period. Publish a migration guide and monitor adoption. The `retirement` helper accepts approved Unix seconds for this specific v1 resource.
- Send `Deprecation` as a Structured Field Date and `Sunset` as an HTTP date only when the schedule is committed. Verify the successor link and the actual retirement behavior.
- Test collection boundaries, invalid requests, status codes, headers, create conflicts, documented operations and a generated client. Confirm the health response matches the running release.

## Ownership

The route owner maintains HTTP semantics, error handling and [generated documentation](openapi-generation.md). Coordinate with [database](drizzle-orm-and-migrations.md) and [identity](auth-and-session-management.md) owners on stored data and request context. Keep domain decisions with the service.
