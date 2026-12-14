---
name: "Drizzle ORM and Migrations"
description: "Define D1 tables and Drizzle RQBv2 relations, generate and verify migrations, test seed replay and choose a Neon transport."
updated: "2026-12-14"
---

# Drizzle ORM and migrations

## Select the project contract

- Prefer D1 for a new SQLite workload that fits its [per-database and account limits](https://developers.cloudflare.com/d1/platform/limits/). Use Neon for required PostgreSQL behavior. Measure the actual workload.
- Check the lockfile and supported runtime before adopting [Drizzle v1](https://orm.drizzle.team/docs/upgrade-v1). This recipe targets RQBv2. Retain the existing package manager and pin a compatible ORM and Kit pair.
- For a deliberate RC adoption, review the versions resolved by `drizzle-orm@rc` and `drizzle-kit@rc`, save exact versions and commit the lockfile. Install Kit as a development dependency. Recheck query types and generated SQL on upgrades.

## Configure D1 migration discovery

Use this generation-only `drizzle.config.ts` for the SQLite schema. Keep PostgreSQL configuration and migration history separate.

```ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/db/schema.ts',
  dialect: 'sqlite',
  out: './migrations',
});
```

Merge this binding into the site's Wrangler configuration. Replace the sample identity with the approved database. Check that the pinned CLI supports [nested migration discovery](https://developers.cloudflare.com/d1/reference/migrations/).

```json
{
  "d1_databases": [{
    "binding": "DB",
    "database_name": "publishing",
    "database_id": "00000000-0000-0000-0000-000000000000",
    "migrations_dir": "migrations",
    "migrations_pattern": "migrations/*/migration.sql"
  }]
}
```

- Inspect the generated tree. The pattern assumes `migrations/<revision>/migration.sql`. For a flat history keep top-level discovery. Verify every existing file and ledger entry before changing a pattern.
- Use one migration runner per database. Here Drizzle Kit generates the files and Wrangler applies them. Do not replay the same changes through Drizzle's migrator. Regenerate Worker binding types after configuration changes.

## Define a schema and relations

In `src/db/schema.ts` map camelCase fields to explicit snake_case names. Choose one ID strategy and enforce invariants in SQL. Column type hints alone cannot constrain writes from other clients.

```ts
import { defineRelations, sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
  updatedAt: integer('updated_at').notNull().default(sql`(unixepoch())`),
  deletedAt: integer('deleted_at'),
}, t => [check('users_role', sql`${t.role} IN ('user', 'admin')`)]);

export const posts = sqliteTable('posts', {
  id: text('id').primaryKey().notNull(),
  slug: text('slug').unique().notNull(),
  authorId: text('author_id').notNull().references(() => users.id),
  publishedAt: integer('published_at'),
}, t => [index('idx_posts_author_id').on(t.authorId)]);

export const relations = defineRelations({ users, posts }, r => ({
  users: { posts: r.many.posts() },
  posts: { author: r.one.users({ from: r.posts.authorId, to: r.users.id }) },
}));
```

- A foreign key enforces integrity. The [relation definition](https://orm.drizzle.team/docs/relations-v2) describes query navigation. Review query plans before adding indexes, including those already provided by unique constraints.
- The example stores Unix seconds. Define conversion at the API boundary. Set `updatedAt` explicitly on updates since its default runs on insert.

## Bind the Worker and query active records

Pass the request's `env.DB` or Hono's `c.env.DB` to this factory. Use the relation metadata when constructing the client. Check the project's generated `D1Database` type.

```ts
import { drizzle } from 'drizzle-orm/d1';
import { relations } from './schema';

export async function activeAuthors(client: D1Database) {
  const db = drizzle({ client, relations });
  return db.query.users.findMany({
    columns: { id: true, name: true },
    where: { deletedAt: { isNull: true } },
    orderBy: { name: 'asc', id: 'asc' },
    limit: 10,
  });
}
```

- When using `with` for nested records, filter the children independently and select only the public fields. A soft delete does not remove related rows. Test list, detail and nested reads.
- Use Zod 4 at input boundaries. Narrow `createInsertSchema` and `createUpdateSchema` from `drizzle-orm/zod` to editable fields, then assign identity and role on the server. Check the matched row count before reporting success.

## Generate and rehearse

For an existing Wrangler project with the tools installed locally, run these commands from the project root.

```bash
pnpm exec drizzle-kit generate --config=drizzle.config.ts
pnpm exec wrangler d1 migrations list DB --local
pnpm exec wrangler d1 migrations apply DB --local
pnpm exec wrangler d1 migrations list DB --local
```

- Review the diff, including rename prompts, defaults, destructive operations and foreign keys. Use a reviewed custom migration for data changes that schema comparison cannot express.
- Rehearse on a clean local database and a disposable copy of the prior schema with representative synthetic rows. Check backfills, constraints, retained references and `PRAGMA foreign_key_check`. Confirm the second listing has no pending migration.
- Use expand, backfill, switch and contract across compatible releases. Record the target and recovery point. Confirm prior code still reads the expanded schema before planning rollback.

## Check migration behavior locally

This SQLite fixture expresses the required database behavior for the sample. Use an empty in-memory database. Keep the fixture out of the migration directory. Compare the results with the actual generated migration.

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CONSTRAINT users_role CHECK (role IN ('user', 'admin')),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  deleted_at INTEGER
);
CREATE TABLE posts (
  id TEXT PRIMARY KEY NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  author_id TEXT NOT NULL REFERENCES users(id),
  published_at INTEGER
);
CREATE INDEX idx_posts_author_id ON posts(author_id);
```

Replay this local-only seed twice. Both tables should still contain one row. Verify that a conflicting slug with a different identity fails.

```sql
INSERT INTO users (id, name) VALUES ('u1', 'Example author') ON CONFLICT(id) DO NOTHING;
INSERT INTO posts (id, slug, author_id, published_at)
VALUES ('p1', 'welcome', 'u1', 1) ON CONFLICT(id) DO NOTHING;
```

Check that the public feed excludes drafts, future dates and deleted authors.

```sql
SELECT posts.slug, users.name FROM posts
JOIN users ON posts.author_id = users.id
WHERE users.deleted_at IS NULL AND posts.published_at <= unixepoch()
ORDER BY posts.published_at DESC, posts.id ASC LIMIT 10;
```

## Release and recover

Only in the authorized release workflow, verify the account, database and migration list before remote application.

```bash
pnpm exec wrangler d1 migrations list DB --remote
pnpm exec wrangler d1 migrations apply DB --remote
pnpm exec wrangler d1 migrations list DB --remote
```

- Check schema, row totals and a real application read after release. If a migration fails, inspect applied history first. Earlier successful migrations may remain. Prefer a forward repair that preserves later writes.
- Check [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) availability and retention on the actual plan. Rehearse recovery separately. A restore requires explicit authority and a plan for intervening writes.

## D1 execution and consistency

- Bind values to prepared statements. Use [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) for ordered statements that must commit together. A statement error rolls back the batch. D1 manages transaction control.
- Updating zero rows is not a statement error. Encode dependent invariants as database constraints or a single conditional statement. For replayable business operations, enforce unique operation identity and reconcile outcomes.
- For read replication, use the [Sessions API](https://developers.cloudflare.com/d1/best-practices/read-replication/) and carry the bookmark for sequential reads across requests. Choose `first-primary` when the first read needs the latest primary state.
- Check actual rows read, write cost, query plans and latency before and after a change. Consider `PRAGMA optimize` after significant changes.

## Neon and PostgreSQL

- Define a separate `pgTable` schema. Select native PostgreSQL types and timestamp semantics, then generate into a separate PostgreSQL directory with `dialect: 'postgresql'`. Test migrations on an isolated branch first.
- For direct HTTP use `neon()` from `@neondatabase/serverless` with `drizzle-orm/neon-http`. HTTP supports single requests and non-interactive batches. Choose an interactive driver when later statements depend on earlier results.
- For [Hyperdrive](cf-hyperdrive.md) use a compatible PostgreSQL driver with the matching Drizzle adapter. Use the provider-approved migration endpoint for DDL and session-dependent tasks.
