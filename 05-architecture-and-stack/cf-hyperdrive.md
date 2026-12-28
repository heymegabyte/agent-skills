---
name: "cf-hyperdrive"
priority: 2
pack: "architecture"
triggers:
  - "hyperdrive"
  - "postgres"
  - "postgresql"
  - "mysql"
  - "external database"
  - "connection pooling"
  - "legacy database"
  - "hybrid database"
  - "migrate to cloudflare"
  - "multi-region read"
paths:
  - "**/wrangler.{toml,jsonc}"
  - "**/db/**"
  - "**/database/**"
  - "**/*.sql"
---

# Cloudflare Hyperdrive

## Choose the database path

- Start with [D1](drizzle-orm-and-migrations.md) when SQLite fits the query model and storage plan. Hyperdrive connects Workers to a supported external PostgreSQL or MySQL database. It does not migrate tables or create replicas.
- Choose Hyperdrive for an existing database or required engine features. Measure representative queries against a direct connection and separate connection setup, origin execution and cache hits.
- Compare [pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/) and [limits](https://developers.cloudflare.com/hyperdrive/platform/limits/) on the actual plan. Include origin compute, connection capacity, storage and transfer. Do not promise fixed latency savings.

## Verify the origin

- For PostgreSQL, confirm the exact [provider and driver](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/), version, extensions and network requirements. Check Neon, Supabase and other hosted providers against their individual connection guides.
- Prefer the provider's direct endpoint where supported. Supabase recommends a direct connection for Hyperdrive. Validate the actual host and network reachability before assuming a pooled endpoint is compatible.
- For MySQL, use a supported [MySQL driver](https://developers.cloudflare.com/hyperdrive/examples/connect-to-mysql/) and its documented binding fields. The following examples target PostgreSQL only.

## Configure and bind

1. Confirm the approved account, origin and region. In the Cloudflare dashboard create a Hyperdrive configuration for the primary with result caching disabled. Verify the target and copy its configuration ID.
2. If a workload permits stale data, configure a separate catalog binding with agreed cache settings. Record the permitted age and any stale-while-revalidate window. A binding name does not configure caching.
3. Merge the fragment below into the Worker configuration. Substitute the actual ID. Set the project compatibility date, verify Node compatibility and regenerate binding types with the project's Wrangler version.

```toml
compatibility_flags = ["nodejs_compat"]

[[hyperdrive]]
binding = "DB_PRIMARY"
id = "<primary-configuration-id>"

[[hyperdrive]]
binding = "DB_CATALOG"
id = "<optional-catalog-configuration-id>"
```

- Remove the entire `DB_CATALOG` block when unused. Repeat non-inherited bindings in each relevant environment. Confirm each deployed binding targets the intended endpoint.
- For local development use `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_DB_PRIMARY` and the corresponding catalog variable with disposable databases. Keep values outside the repository.
- A direct local connection bypasses Hyperdrive. It cannot verify pool behavior, result caching or edge latency. Remote development can reach the configured database, so verify the target first.

## Select by freshness

- Route writes, permissions, balances and read-after-write operations to the uncached primary. Decide from the operation's consistency requirement, even for GET.
- Use an optional cached binding only for explicitly approved stale-tolerant reads, such as a public catalog. Review the [cache behavior](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/) and confirm freshness after changes.
- A Neon read replica can lag the primary. With a cache in front of a replica, measure both sources of delay. When freshness is uncertain, use the primary.

## PostgreSQL client lifecycle

This JavaScript helper takes the `Client` constructor from `pg`. Call it inside the request after validating the authorized tenant context. The server chooses cache eligibility. Return only the fields required by the view.

```js
export function chooseBinding(env, allowStale = false) {
  return allowStale === true && env.DB_CATALOG ? env.DB_CATALOG : env.DB_PRIMARY;
}

export async function listProducts(Client, env, tenantId, allowStale = false) {
  const binding = chooseBinding(env, allowStale);
  const client = new Client({ connectionString: binding.connectionString });
  try {
    await client.connect();
    const { rows } = await client.query(
      'SELECT id, name FROM products WHERE tenant_id = $1 ORDER BY id LIMIT 50',
      [tenantId],
    );
    return rows;
  } finally {
    await client.end();
  }
}
```

- Keep the client scoped to one request. Hyperdrive owns the origin pool. Use one connected client for every statement in an explicit transaction. Roll back on failure before closing the client.
- For [Drizzle](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/drizzle-orm/), create the `drizzle-orm/node-postgres` client inside the same scope. Pass the connected client and the PostgreSQL relation metadata. Await all queries before cleanup.

## Postgres.js alternative

For a project using `postgres`, pair it with `drizzle-orm/postgres-js`. The sample limits a serial request to one connection. Tune concurrency against Worker and origin limits.

```ts
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { relations } from './pg-schema';

export async function recentProducts(binding: Hyperdrive) {
  const client = postgres(binding.connectionString, { max: 1 });
  try {
    const db = drizzle({ client, relations });
    return await db.query.products.findMany({
      columns: { id: true, name: true },
      where: { published: true },
      orderBy: { id: 'desc' },
      limit: 10,
    });
  } finally {
    await client.end();
  }
}
```

- The example assumes a public products table with `id`, `name` and `published`. For tenant-specific data require an authorized tenant predicate as well. Keep the application response schema explicit.
- Set `fetch_types: false` only after verifying the types required by the application. This can save a type lookup when custom or array decoding is unnecessary. Test round trips for the actual columns.

## Pooling and prepared statements

- [Transaction pooling](https://developers.cloudflare.com/hyperdrive/concepts/connection-pooling/) allows different transactions to use different origin connections. Avoid depending on session state across transactions. Keep transactions short.
- Bind values using the driver API. Verify named statement support for the chosen driver and query generator. Plan reuse and result caching are separate decisions. Parameterization alone cannot promise either.
- For migrations and maintenance requiring a persistent database session, follow the provider's direct connection guidance and the [migration workflow](drizzle-orm-and-migrations.md).

## Verify the result

- Exercise primary-only reads, stale-tolerant reads, unavailable catalog configuration, failed connection and failed query. Confirm cleanup and check that primary reads observe committed changes.
- On an authorized deployment record workload, release, configuration IDs, region, connection counts, error rate, p50 and p95 latency, cache hit rate and observed staleness. Compare equivalent loads against the baseline.
- Review [metrics](https://developers.cloudflare.com/hyperdrive/observability/metrics/) and [troubleshooting](https://developers.cloudflare.com/hyperdrive/observability/troubleshooting/). If caching violates the freshness budget, switch affected reads to the verified uncached primary and retest.
