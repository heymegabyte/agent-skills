# Verify restored artifacts and recovery targets

An object list cannot restore missing bytes. The former sequence deployed before validating restored state.

## Section research

### 08-deploy-and-runtime-verification/backup-and-disaster-recovery.md

- Lines 1–15. Inventory dependencies and agree on recovery targets and a common cutoff. [dr](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery.html), [rto](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_backing_up_data_periodic_recovery_testing_data.html).
- Lines 16–20. Verify plan-specific recovery limits and preserve actual binary data, expiration and metadata. [travel](https://developers.cloudflare.com/d1/reference/time-travel/), [kv](https://developers.cloudflare.com/kv/api/list-keys/), [value](https://developers.cloudflare.com/kv/api/read-key-value-pairs/), [fresh](https://developers.cloudflare.com/kv/concepts/how-kv-works/), [expiration](https://developers.cloudflare.com/kv/api/write-key-value-pairs/), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [download](https://developers.cloudflare.com/r2/objects/download-objects/).
- Lines 21–30. Include deployment state and database-specific captures. Verify export targeting. [dns](https://developers.cloudflare.com/dns/manage-dns-records/how-to/import-and-export/), [deploy](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/), [coolify](https://coolify.io/docs/databases/backups), [export](https://developers.cloudflare.com/d1/best-practices/import-export-data/), [cli](https://developers.cloudflare.com/d1/wrangler-commands/).
- Lines 31–36. Separate monitoring from backup work and retain known recoverable copies. [cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/), [policy](https://developers.cloudflare.com/r2/buckets/object-lifecycles/), [locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/).
- Lines 37–54. Reject absent, duplicate or altered copies using independent byte lengths and digests. [digest](https://nodejs.org/api/crypto.html), [rto](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_backing_up_data_periodic_recovery_testing_data.html).
- Lines 55–74. Run both local consistency checks and compare elapsed time and data loss separately. [sql](https://www.sqlite.org/pragma.html), [foreign](https://developers.cloudflare.com/d1/sql-api/foreign-keys/), [dr](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_planning_for_recovery.html).
- Lines 75–86. Rehearse isolated restoration before routing traffic. Verify business outcomes and rollback limitations. [migration](https://developers.cloudflare.com/d1/reference/migrations/), [deploy](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/), [travel](https://developers.cloudflare.com/d1/reference/time-travel/), [rto](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_backing_up_data_periodic_recovery_testing_data.html).

### tests/restore-drills.test.mjs

- Lines 1–25. Check independent manifests and same-length mutation. [test](https://nodejs.org/api/test.html), [digest](https://nodejs.org/api/crypto.html).
- Lines 26–51. Exercise target boundaries and detect foreign key orphans even when counts match. [sql](https://www.sqlite.org/pragma.html), [sqlite](https://nodejs.org/api/sqlite.html), [test](https://nodejs.org/api/test.html).

### package.json

- Lines 61–61. Run the five additional suites and manual policy controls. [test](https://nodejs.org/api/test.html), [child](https://nodejs.org/api/child_process.html).

### bin/check-package-closure.mjs

- Lines 91–97. Verify all six published guide paths. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

The local fixture checks data consistency and budgets. No live recovery or hosted backup was attempted.
