# Cloudflare 2026 Platform Updates — Quick Reference

Verify compatibility dates, feature availability, region, plan and current limits before making a decision. Keep the project's pinned toolchain and production policy authoritative.

## Workers runtime

- Use service bindings for trusted internal calls. Expose narrow RPC methods and authorize the caller. Keep HTTP endpoints where protocol interoperability matters.
- Benchmark placement with the actual data path. Test gradual rollouts against both schema versions and record the version serving each request.
- Configure traces and export destinations explicitly. Verify a sampled trace end to end, redact sensitive data and measure ingestion and retention costs.

## D1

- For read replication use `env.DB.withSession('first-primary')` when the first read must reach the primary. Keep subsequent queries in the session and propagate its bookmark only within the intended scope.
- Use `db.batch` for ordered statements in a transaction. Bind input values, check write effects and avoid retrying non-idempotent operations blindly.
- Check [plan limits](https://developers.cloudflare.com/d1/platform/limits/), recovery window and jurisdiction before provisioning. Rehearse restoration and verify independent backups.

## R2

Choose storage class and lifecycle based on retention, retrieval and deletion costs. For event-driven processing configure bucket notifications to a queue. Ensure consumers tolerate duplicate and delayed events.

## Durable Objects

For new classes declare SQLite migrations explicitly. Resolve stable identities with `getByName` on a compatible runtime. Alarms may retry. Persist enough information for safe replay.

## Workflows and scheduling

- Workflows coordinate recoverable multi-step operations. Keep external effects idempotent across step retries.
- Queues decouple producers from consumers. Configure retry limits and dead-letter handling.
- Use Durable Object alarms for entity-local timers. Reserve project Cron Triggers for approved monitoring.

## Vectorize

Match dimensions and similarity metric to the embedding model. Verify index limits, tenant filters, metadata indexes and result size against the deployed version.

## Hyperdrive

Validate driver and database support for PostgreSQL or MySQL. Use an uncached path when stale reads would affect authorization or correctness. Measure actual pooling and query behavior.

## AI Gateway

For approved product traffic configure gateway options explicitly and verify routing, logging, fallback and cache isolation. Keep local subscription CLI traffic outside this path.

## Containers

Use a configured container class and select an instance through the supported SDK. Verify startup, health, idle shutdown and durable storage separately. Keep untrusted workloads isolated.

## Wrangler and bindings

- Generate types with the pinned `wrangler types`. Verify JSONC or TOML against the installed schema. Keep secrets out of plaintext configuration.
- Prefer local fixtures. A remote binding performs real operations against its configured target. Verify identity and use a dedicated test resource.
- Add only required bindings. D1 uses `d1_databases`, R2 uses `r2_buckets`, KV uses `kv_namespaces`, Vectorize uses `vectorize` and Durable Objects use `durable_objects.bindings`.
- Verify producer and consumer bindings, asset routing and generated types for each environment. Treat profile switches and provider migrations as separate reviewed changes.

## Authentication and Drizzle

- Use [Better Auth or retained Clerk integrations](auth-and-session-management.md). Separate service credentials from user sessions.
- Check the installed Drizzle version before choosing relational query syntax. Verify emitted SQL and tenant predicates on representative data. See [starter wiring](cf-saas-template-stack.md).
