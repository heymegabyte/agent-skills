# Audit data implementation

Use the [audit policy](../rules/pii-handling-discipline.md) to decide whether any identifier is needed. Treat linkable digests and event references as restricted data.

## D1 examples

Use these examples for new tables after review. For existing tables, inventory readers, exports and retention jobs before migration. Keep direct identifiers and free-form metadata out of these rows.

```sql
CREATE TABLE login_attempts (
  id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(16)))),
  email_sha256 TEXT CHECK (email_sha256 IS NULL OR
    (length(email_sha256) = 64 AND email_sha256 NOT GLOB '*[^0-9a-f]*')),
  ip_sha256 TEXT CHECK (ip_sha256 IS NULL OR
    (length(ip_sha256) = 64 AND ip_sha256 NOT GLOB '*[^0-9a-f]*')),
  outcome TEXT NOT NULL CHECK (outcome IN ('success','wrong_password','not_found','rate_limited')),
  attempted_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE TABLE payment_events (
  provider TEXT NOT NULL CHECK (provider IN ('stripe','square')),
  provider_event_id TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (provider, provider_event_id)
);
CREATE TABLE security_events (
  id TEXT PRIMARY KEY NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('api_key_created','mfa_disabled','password_reset')),
  severity TEXT NOT NULL CHECK (severity IN ('info','warn','critical')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
```

## Login outcome

Use the shipped [scrub-pii utility](../template/utils/scrub-pii.ts). Copy the template into the consuming project beside this adapter or compile it with the project build. [Node 24](https://nodejs.org/docs/latest-v24.x/api/typescript.html) does not strip types inside `node_modules`. The following adapter assumes validated inputs, a trusted outcome and an approved need for both digests.

```ts
import { scrubPii } from './scrub-pii.ts'

export async function recordLogin(db: D1Database, email: string, ip: string | null,
  outcome: 'success' | 'wrong_password' | 'not_found' | 'rate_limited') {
  const row = await scrubPii({ email, ip }, ['email', 'ip'])
  await db.prepare(
    'INSERT INTO login_attempts (email_sha256, ip_sha256, outcome) VALUES (?, ?, ?)'
  ).bind(row.email_sha256, row.ip_sha256 ?? null, outcome).run()
}
```

- Select only known fields from a validated event. Never log the source row on an exception. Exclude raw headers, tokens, names, addresses, phone numbers and user content.
- The helper hashes selected strings and omits nullish values. It does not recursively filter metadata. Use a separate schema with explicit permitted values for any extra fields.
- A matching digest can correlate events. It does not prove identity or anonymize a record. See [Recital 26](https://gdpr-info.eu/recitals/no-26/).

## Retention review

- Set reviewed cutoffs for each table. Use UTC epoch seconds with this schema. Restrict deletion jobs to eligible records and exclude documented holds.
- Preview candidate counts with [bound parameters](https://developers.cloudflare.com/d1/worker-api/prepared-statements/). Recheck eligibility before deleting in bounded batches and verify the result.
- Test equality at the cutoff, exceptions and restoration from backups. For deletion requests use the [separate request ledger](right-to-deletion.md).

```sql
SELECT count(*) FROM login_attempts WHERE attempted_at < ?;
```
