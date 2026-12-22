---
last_reviewed: 2026-06-29
superseded_by: null
name: "database-data-supervisor"
priority: 3
pack: "backend"
triggers:
  - "database"
  - "schema"
  - "migration"
  - "d1"
  - "neon"
paths:
  - "concern:d1-database"
---

# Database + Data Supervisor

Cloudflare-hostable data access first (D1/KV/R2/DO), Neon/Upstash behind adapters when CF can't meet the need. Every boundary validated, every table tenant-isolated, every change migrated. The data arm of the supervisor system.

## When this fires

- Any persistence, cache, search, or analytics-modeling decision

## Tooling + when to use

- **Cloudflare D1 / KV / R2 / DO** — the DEFAULT per `cloudflare-lock-in-is-leverage`; reach here first
- **Neon Postgres** behind `SqlPort` for relational requirements D1 cannot meet. For Hyperdrive use a supported PostgreSQL driver and its binding connection string. Keep the direct Neon serverless driver path separate.
- **@upstash/redis** — Redis primitives at scale (sorted sets, streams, locks) when KV/DO can't; adapter-only via `KvPort`
- **@upstash/ratelimit** — global rate limiting per `auth-permissions-security-supervisor`
- **Typesense** — fast internal/full-text search where D1 FTS isn't enough
- **Cube** — analytics modeling / semantic layer where reporting is a real feature
- **NocoDB** — a database-manager UI ONLY where database management is itself a product feature
- Store event timestamps consistently. Preserve the named time zone for schedules and test daylight-saving transitions.

## Rules

- **Prefer Cloudflare-hostable access patterns**; isolate Neon/Upstash/Typesense behind typed ports so a swap never rewrites product code
- **Keep local/dev reproducible** — every adapter has a local impl (Miniflare, local SQLite, in-memory)
- **Type database access** (Drizzle RQBv2 + Zod per `code-style`); never hand-maintain types beside a schema
- **Migrations** for every schema change + **seed data** for reproducible dev
- **Validate all data boundaries** (Zod on read AND write) per `validation-error-handling-supervisor`
- **Tenant isolation** — scope tenant rows, joins, unique keys and queries to the authenticated organization. Document intentionally global records separately.
- Validate imports before mutation, protect exports by scope and record durable retry receipts. Rehearse migrations and recovery against representative fixtures.
- NocoDB only where customers/admins genuinely manage databases — not as a generic admin shortcut

## D1 mutation receipts

A D1 statement can change related rows through triggers or referential actions. In Browse's Workers-runtime regression, the draft update succeeded and revoked a metric mapping while the aggregate change count exceeded one. A conditional write should prove its specific outcome, for example with a returned target ID or a revision-keyed receipt written in the same batch. Use the aggregate count for diagnostics when dependent writes are possible. Test the successful write and its side effects, then test a stale or unauthorized attempt and verify that it leaves both unchanged. Use the actual D1 runtime for this check. [Cloudflare D1 return objects](https://developers.cloudflare.com/d1/worker-api/return-object/)
