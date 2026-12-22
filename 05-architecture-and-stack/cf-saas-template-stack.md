---
name: "cf-saas-template-stack"
priority: 2
pack: "architecture"
triggers:
  - "saas"
  - "starter"
  - "template"
  - "better auth"
  - "drizzle"
  - "tanstack start"
paths:
  - "**/auth.ts"
  - "**/drizzle.config.ts"
  - "**/alchemy.run.ts"
---

# CF SaaS Template Stack

Use React 19, Vite, TanStack Router and `@theme.tools/ui` with Hono on Workers. Keep shared behavior in its approved package and use the snippets below as integration boundaries. Inspect the consumer lockfile before selecting imports.

## Better Auth on D1

Use the [Drizzle adapter](https://www.better-auth.com/docs/adapters/drizzle) version that matches Better Auth. Generate and migrate the tables required by the configured plugins. Keep private credentials in Worker secrets. Validate the configured base URL against approved HTTPS origins before startup.

```ts
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './db/schema'

export function createAuth(env: Env) {
  const db = drizzle(env.DB, { schema })
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'sqlite', schema }),
    socialProviders: {
      github: {
        clientId: env.GITHUB_CLIENT_ID,
        clientSecret: env.GITHUB_CLIENT_SECRET,
      },
    },
  })
}
```

Mount [the Hono handler](auth-and-session-management.md). Preserve Set-Cookie headers on redirects and test session refresh. For existing TanStack Start server functions that set cookies, use [tanstackStartCookies](https://www.better-auth.com/docs/integrations/tanstack) from `better-auth/tanstack-start` last in the plugin list.

## Migrations

- Generate reviewed SQLite migrations locally. Verify schema changes, backups and recovery against a disposable database before applying an approved production migration.
- Choose one migration owner. For [D1 HTTP](https://orm.drizzle.team/docs/guides/d1-http-with-drizzle-kit), validate the target account and database, use a scoped secret and isolate remote commands from local generation.
- Keep Wrangler bindings and migration paths consistent with the selected project. Record the applied version and verify the actual schema.

## Hono RPC and scoped reads

Place this route after authentication and membership validation. Use an app with typed `db` and `tenantId` variables initialized on every protected request. Use Drizzle's `eq` with an explicit, safe response projection.

```ts
const routes = app.get('/api/orders', async c => {
  const tenantId = c.get('tenantId')
  if (!tenantId) return c.json({ error: 'Forbidden' }, 403)
  const rows = await c.get('db').select({ id: orders.id })
    .from(orders).where(eq(orders.tenantId, tenantId)).limit(50)
  return c.json(rows, 200, { 'Cache-Control': 'no-store' })
})
export type AppType = typeof routes
```

```ts
import { hc } from 'hono/client'
import type { AppType } from './worker'

export async function loadOrders(origin: string) {
  const response = await hc<AppType>(origin).api.orders.$get()
  if (!response.ok) throw new Error('Orders unavailable')
  return response.json()
}
```

- Supply a trusted same-origin base. Add stable ordering and cursor pagination before exposing larger collections. On SSR use request-scoped clients and forward credentials only to approved services.
- Scope TanStack Query keys by user, tenant, filters and cursor. Clear private entries on logout or tenant change. Route guards complement server authorization.
- For compatible Drizzle v1 releases use [Drizzle Zod](https://orm.drizzle.team/docs/zod) with Zod 4. Allowlist client fields, reject unknown properties and set ownership, role, price and timestamps on the server.

## Provisioning and CLI boundaries

- Use the repository's approved provisioning path. Before adopting existing resources inspect ownership, state, deletions and recovery. Re-running a deployment can still change live data.
- For dual-mode tools branch on `process.argv[2] === 'mcp'` before starting any prompts. In stdio mode reserve stdout for protocol messages and put diagnostics on stderr.
- Verify protected route direct access, unauthorized reads, tenant switches, failed migrations and clean stdio output. See [platform bindings](cf-2026-updates.md), [agents](cf-agents-do-pattern.md) and the `/saas` command in the source checkout.
