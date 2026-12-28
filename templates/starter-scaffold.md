---
name: "Starter Scaffold"
description: "Start a Hono Worker locally and verify each service before enabling a SaaS workflow."
---

# Starter Scaffold Template

Inspect the selected repository, existing template and deployment target first. A directory name cannot establish ownership of a domain. Start locally with a health route. Add the product journey, integrations and release checks before deploying.

## File Structure

```text
project-root/
├── AGENTS.md                 # Project instructions and ownership
├── openspec/                 # Requirements and verification records
├── src/
│   ├── index.ts              # Hono entry point
│   ├── routes/               # Validated handlers and tenant checks
│   ├── db/                   # Schema and versioned migrations if selected
│   └── web/                  # React application and routes
├── public/                   # Static assets
├── tests/                    # Worker tests and homepage-first journeys
├── package.json              # Scripts and selected dependencies
├── tsconfig.json
└── wrangler.toml
```

Retain native client settings only when needed. Ignore local secrets, credentials, machine state and private test artifacts. Keep the project's approved package manager and lockfile.

## wrangler.toml Skeleton

Use one authoritative configuration. Replace the sample name and verify compatibility before adopting the date. This example defines no remote bindings or domain routes.

```toml
name = "example-health"
main = "src/index.ts"
compatibility_date = "2025-04-01"
workers_dev = false
preview_urls = false
```

## src/index.ts Skeleton

Install Hono as a runtime dependency and Wrangler as a development dependency. The route tests handler availability only. Verify the running revision and dependent services separately.

```typescript
import { Hono } from 'hono'
import { secureHeaders } from 'hono/secure-headers'

const app = new Hono()
  .use('*', secureHeaders())
  .get('/api/health', (c) => {
    c.header('Cache-Control', 'no-store')
    return c.json({ status: 'ok' })
  })

app.notFound((c) => c.json({ code: 'NOT_FOUND' }, 404))
app.onError((_error, c) => c.json({ code: 'INTERNAL' }, 500))

export type AppType = typeof app
export default app
```

## Bindings and services

- Define bindings only for enabled services. Generate runtime types with the project's local `wrangler types` after configuration changes. Supply credentials through platform secrets and local ignored files.
- For D1, bind the verified database ID and set the migration directory to match generated SQL. Use Drizzle, exercise migrations on disposable data and check compatibility with both the new and previous Worker.
- Use Better Auth by default. Keep compatible existing authentication when required. Validate inputs with Zod and enforce tenant membership on every protected operation.
- For Stripe, verify signatures against the original body before processing. Record event IDs, handle retries and reconcile entitlements server-side. Use test credentials during development.
- Verify Turnstile on the server for protected forms. Use Amazon SES for transactional mail and a delivery sink in tests. Avoid logging request bodies, session tokens or personal data.

## Product and dependency checks

Compose React 19 and Vite routes with `@theme.tools/ui` and the shared libraries. Build the UI and configure the resulting assets. Ensure missing API paths cannot fall back to a successful HTML response.

Resolve compatible versions against the approved registry and test a clean lockfile install. Review dependency and lifecycle-script changes. Use the repository's actual type, lint, unit and browser commands.

## First Deploy Sequence

1. Start the Worker locally with `wrangler dev --local`. Assert JSON and no-store on `GET /api/health` and a 404 for an unknown API path. Test authentication failures and business behavior separately.
2. Check account, project, release owner, environment, existing bindings, flags and recovery procedure. A local dry run cannot certify production access.
3. Verify the migration plan, backups and rollback limits. Apply only authorized migrations to the selected database. Recheck data before switching traffic.
4. Publish the reviewed build through the project release path. Purge the affected cache entries using the authorized zone and approved scope.
5. Verify the actual deployed revision, health, direct navigation and primary customer journey with isolated data. Record evidence and stop on mismatches before announcing availability.
