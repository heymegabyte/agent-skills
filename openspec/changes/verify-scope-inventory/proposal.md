## Why

Historical summary counts disagree with the per-consumer records. A basename can refer to two organizations. Relying on the totals risks skipping consumers during migration.

## What Changes

- Reconcile both committed snapshots offline, preserving their historical contents and separate counting methods.
- Verify repository identity, recorded package ranges, routing and infrastructure aggregates. Rebuild per-consumer totals and flag ambiguous references.
- Distinguish internal consistency from live adoption and source-level verification.

## Impact

Use the derived report to prioritize checks. Keep the existing TypeScript scanner as the source verification path. No account, deployment or checkout changes.
