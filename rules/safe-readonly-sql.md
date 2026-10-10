---
name: "safe-readonly-sql"
priority: 2
pack: "backend"
triggers:
  - "run a query"
  - "read-only sql"
  - "ad-hoc query"
  - "query the database"
  - "neon run_sql"
  - "inspect the data"
  - "select from"
paths:
  - "src/**"
  - "worker/**"
  - "scripts/**"
---

# Safe Read-Only SQL (ad-hoc queries)

Drizzle governs application queries. This governs **ad-hoc / investigative** SQL an agent runs against Neon or D1 (e.g. the Neon MCP `run_sql`, a debug script). Defense-in-depth, 5 layers — **the DB-enforced layer is primary; string checks are secondary.** Absorbed from sanjay3290/ai-skills `postgres`.

## Layer 1 — DB-enforced read-only (PRIMARY — do not rely on string checks)

- **Neon (Postgres):** connect as a dedicated `readonly_user` role (`GRANT SELECT` only), and open the session read-only:

```sql
SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY;  -- or BEGIN TRANSACTION READ ONLY
SET statement_timeout = '30s';                          -- server-enforced runaway guard
```

- **D1 (SQLite):** no read-only transaction mode → Layers 2–3 become the primary guard. Never expose a write-capable D1 binding to an ad-hoc query path; use a separate read binding.

## Layer 2 — statement allowlist (prefix match, not denylist)

Allow only: `SELECT`, `WITH`, `SHOW`, `EXPLAIN`, `DESCRIBE`/`PRAGMA`. Denylists are bypassable; allowlist the safe prefixes and reject everything else.

## Layer 3 — single-statement enforcement (anti stacked-query injection)

Strip one trailing `;`, then reject if any `;` remains — blocks `SELECT 1; DROP TABLE users` chaining. One statement per call.

## Layer 4 — resource caps

Auto-inject `LIMIT 10000` when absent; cap returned column width (~100 chars, truncate with `…`); refuse unbounded scans on hot tables. Prevents OOM / token blowups from a fat result set.

## Layer 5 — credential-leak suppression in errors

Never surface raw driver errors containing `password`/`authentication` — replace with `"Authentication failed. Check credentials."` so connection strings never land in logs or chat. Per `rules/structured-logging.md` + `rules/pii-handling-discipline.md`.

## Multi-connection routing

Keep a `databases[]` registry (name + prose `description` + creds, `chmod 600`). Route a query to a DB by matching intent against `description`; inspect schema (`describe_table_schema`) before running. Pairs with the Neon MCP.

## Anti-patterns

- Trusting a string regex as the ONLY guard — always back it with a read-only DB role/session.
- Running ad-hoc SQL through the app's write-capable connection.
- Returning unbounded result sets into context.

## See

- `05-architecture-and-stack/drizzle-orm-and-migrations.md` (app queries) · `13-observability-and-growth/mcp-server-registry.md` (Neon MCP) · `rules/pii-handling-discipline.md` · `rules/data-residency-by-default.md`.
- Source: [sanjay3290/ai-skills `postgres`](https://github.com/sanjay3290/ai-skills/tree/main/skills/postgres).
