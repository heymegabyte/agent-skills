# Distinguish stalled jobs from unknown health

An empty age query cannot prove pipeline health. The old recovery example recommended unsafe direct changes.

## Section research

### 08-deploy-and-runtime-verification/pipeline-health-check.md

- Lines 1–10. Distinguish scope, timestamps and operational symptoms. [slo](https://sre.google/sre-book/monitoring-distributed-systems/), [status](https://developers.cloudflare.com/workflows/build/workers-api/), [sqlite](https://www.sqlite.org/lang_datefunc.html).
- Lines 11–33. Bind the observation time, flag unrecognized states and separate malformed or future timestamps. [sqlite](https://www.sqlite.org/lang_datefunc.html), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [constraints](https://www.sqlite.org/lang_createtable.html).
- Lines 34–51. Require independent release, canary, scheduled job and Workflow observations. [status](https://developers.cloudflare.com/workflows/build/workers-api/), [cron](https://developers.cloudflare.com/workers/configuration/cron-triggers/), [slo](https://sre.google/sre-book/monitoring-distributed-systems/).
- Lines 52–61. Check failures and rehearse migration recovery, including cascading dependencies. [retries](https://developers.cloudflare.com/workflows/build/rules-of-workflows/), [foreign](https://developers.cloudflare.com/d1/sql-api/foreign-keys/), [migrate](https://developers.cloudflare.com/d1/reference/migrations/), [sqlitealter](https://sqlite.org/lang_altertable.html), [restore](https://developers.cloudflare.com/d1/reference/time-travel/).
- Lines 62–68. Reconcile before retrying. Treat the historical incident as a local account with no independent production confirmation. [retries](https://developers.cloudflare.com/workflows/build/rules-of-workflows/), [slo](https://sre.google/sre-book/monitoring-distributed-systems/).

### tests/pipeline-health.test.mjs

- Lines 1–33. Run the query in local SQLite with a read-only connection after setup. [sqltest](https://nodejs.org/api/sqlite.html), [sqlite](https://www.sqlite.org/lang_datefunc.html).
- Lines 34–43. Reject missing evidence and false-like strings. [node](https://nodejs.org/api/test.html), [slo](https://sre.google/sre-book/monitoring-distributed-systems/).

### package.json

- Lines 61–61. Exercise all six offline tests in the catalog. [node](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–98. Require each distributed guide and the related launch checklist. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).

## External boundary

The fixture does not determine the deployed schema, actual scheduler health or recovery readiness.
