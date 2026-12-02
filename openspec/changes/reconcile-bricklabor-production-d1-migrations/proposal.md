# Reconcile Brick Labor production D1 migration history

A read-only preflight for the RTK caller pin on Brick Labor main
`96a13248aed8520936bc41ae17c5c8b7b9d36ce1` found four migrations that Wrangler
still lists as pending. Live D1 already contains `gig_claims.payout_transfer_id`,
`gigs.started_at`, `customer_referrals.dub_short_link`, and
`affiliate_profit_share`. It lacks `provider_webhook_events`. The reported
pending filenames begin with 0127a, 0139a, 0188, and 0189.

Blindly applying the pending list would try to repeat column renames or
additions. The missing 0188 table backs the atomic event reservations described
in the Brick Labor migration ledger, including payment-provider webhook
deduplication. Reconcile this as a separate production database change before
relying on a clean migration preflight for deployment.

The Brick Labor production database owner should first establish exact schema
and migration-history differences, including indexes, and obtain a recoverable
D1 snapshot. Rehearse an idempotent reconciliation against a representative
copy. Acceptance requires one matching migration history, the expected table
and indexes, verified concurrent webhook reservation behavior without real
payment mutations, and a documented recovery procedure. Priority is high
because an unsafe migration retry could interrupt payment ingestion.

Read-only D1 follow-up verified both referral columns, the nonunique partial
payout-transfer index, and all three affiliate profit-share indexes. SQLite
executed the exact 0188 SQL twice and preserved a synthetic reservation and the
lease index. The focused Workerd suite stopped before executing any tests
because its Vitest runtime could not import `assertTypes` from
`@vitest/utils`. Live reconciliation and end-to-end verification remain open.

The frozen install hoists Vitest 3.2.4's `@vitest/expect` and `@vitest/spy`
while the Worker pool runs Vitest 4.1.12. In the disposable worktree, resolving
both packages to the nested 4.1.12 copies already present in the lockfile let
the three focused Workerd tests pass. They cover concurrent Square, Stripe,
and Cal.com deliveries at the local Worker HTTP entrypoint. The temporary
links were removed and the original dependency directories restored. The
standard frozen-install test path still needs a reproducible resolution fix.

A clean frozen Bun 1.4.4 install of the isolated Brick Labor candidate resolves
`@vitest/expect` and `@vitest/spy` 4.1.12 at the project root and retains
Storybook's nested 3.2.4 copies. The focused three tests passed without an
overlay, followed by all 15 tests in the Workerd suite. The candidate's
package and lockfile edits remain isolated from production.

The live D1 ledger holds 191 records, including `0127_retire_square_payroll.sql`
and `0139_gig_started_at.sql`. Git commit `3ed9c98e` renamed those files
with identical contents. Current source differs from the recorded names'
historical files only in header comments. These pending names represent
historical aliases and must not replay their SQL.

A SQLite rehearsal of 0189 matched the live referral columns and all three
affiliate index definitions. Tokenized SQL identified three missing live
checks for positive gross cents, the 0–5000 share-basis-point range, and
nonnegative share cents. A targeted aggregate query found zero rows that
violate these checks. Production reconciliation must establish those
constraints before recording 0189 as applied. No live D1 writes were made.

The live affiliate table is empty. Among explicit SQLite schema definitions,
only the table and its three indexes mention it. A disposable SQLite
rehearsal built from those definitions preserved a synthetic row through the
table reconstruction, enforced all three missing checks, and rolled back to
the exact starting schema and data. Obtain a production restore point and
revalidate those preconditions immediately before any authorized live change.
