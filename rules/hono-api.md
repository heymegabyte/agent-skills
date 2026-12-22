---
last_reviewed: 2026-10-04
superseded_by: null
name: "hono-api"
priority: 2
pack: "backend"
triggers:
  - "hono"
  - "worker api"
paths:
  - "concern:hono-stack"
  - "concern:cloudflare-workers"
---

# Hono API Rules

Build typed Hono routes on Workers with runtime validation, explicit bindings and consistent responses.

## Core patterns

- Chain inline handlers and export `typeof routes` from the completed chain for `hc<AppType>`. Return explicit status codes for typed responses.
- Register middleware before the routes it protects. Use a safe request ID, scoped CORS, size limits, authentication and resource authorization.
- Use `app.route()` for subapps and `app.onError()` plus `app.notFound()` for centralized handling.

## Conventions

- Validate params, query, headers and supported content types. Use `@hono/zod-validator` for ordinary JSON bodies and consume validated data.
- For [signed webhooks](webhook-receiver-architecture.md), preserve the original body for provider authentication before schema validation.
- Apply [problem details](validation-error-handling-supervisor.md) consistently, including middleware failures. Keep provider-specific responses compatible.

- Verify Turnstile tokens on protected forms server-side. Check success, expected hostname and action. Reject missing, expired and reused tokens.

- Use the rate-limiting binding for abuse control. For strict shared quotas use coordinated state. Never count concurrent writes with a KV read-modify-write.
- Expose the project health route with safe release identity and readiness. Avoid leaking bindings and account details.

## Factory + chaining

Use `createFactory()` for reusable middleware with shared context types. Check the installed Hono version before selecting presets.
Test the composed app through its public paths, including invalid input, denied access and error contracts.

## D1 patterns

- Bind parameters to prepared statements. Use D1 batch execution for transactional groups of dependent SQL writes.
- Keep remote side effects outside database transactions. Verify the configured Drizzle dialect and generated SQL against the actual schema.

- Use D1 Sessions and bookmarks for sequential consistency with replicas. Use a primary-first session when the first read requires fresh state.

- Verify plan limits, data location and Time Travel retention. Exercise recovery on isolated data before relying on a restore procedure.

## Workers patterns

- Budget CPU, memory, body size, subrequests and elapsed time separately by plan and trigger. Enforce application deadlines.

- Reserve `ctx.waitUntil()` for best-effort work. Persist required work before responding. Never fail open around authentication.

- Prefer `WorkerEntrypoint` RPC for typed internal methods. Use service binding fetch when the boundary intentionally exposes HTTP semantics.

- Generate binding types with `wrangler types`. Verify required secrets separately. Remote bindings may affect real resources even during local testing.

## Durable Objects

Use a stable authorized object identity for each coordination domain. Bind the namespace and declare migrations for new SQLite-backed classes.
Check storage and connection limits per plan. Test concurrent updates and restart recovery.

## R2 patterns

Apply lifecycle transitions and expiration by data class. Respect retention and deletion obligations.

Use object notifications for asynchronous processing with idempotent consumers and a recovery path.

## Vectorize

Match embedding dimensions and distance metric to the index. Verify metadata filters, namespace isolation and query limits against the deployed version.

## Hyperdrive

Use compatible database drivers and bound queries. Check cache settings and avoid stale reads for permissions, balances and immediate write confirmation.

## AI Gateway

Configure a gateway explicitly for supported product traffic. Verify routing and data retention. Keep internal development CLIs outside the product gateway.

## Workflows

Use durable steps for long-running orchestration. Persist serializable results, assign stable step names and protect external writes against retries.

## Containers

For native workloads configure a container class, image, binding and instance routing. Verify startup, readiness, resource limits and shutdown.

## Clerk M2M JWT

For existing Clerk machine identities use the documented verifier for the configured token type. Restrict intended recipients and granted scopes.
Do not substitute a user session validation path for machine authorization.

## OpenAPI generation

Derive the API description from runtime schemas. For `hono-openapi`, use its installed route metadata, validator and specification handler.
Keep a single generator per API. Test the generated document against actual statuses, response media types and error schemas.
