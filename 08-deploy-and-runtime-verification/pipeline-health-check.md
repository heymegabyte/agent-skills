# Pipeline health before a build

Inspect unfinished work before triggering another generation job. Identify the target environment, deployed release, primary database, Workflow instance, site and last completed step. Use the authorized operator interface. Stop on missing or ambiguous evidence.

## Read-only triage

Confirm the current schema and status vocabulary against the deployed writer. This example expects UTC text or an explicit offset in `updated_at`, soft deletion and a 30-minute review threshold. A site update is only a proxy for job progress.

Bind one UTC observation timestamp as parameter 1. Use a dedicated progress timestamp when available. For an integer epoch column use the documented unit and convert explicitly.

```sql
WITH observed AS (
  SELECT id, status, unixepoch(?1) - unixepoch(updated_at) AS age_s
  FROM sites
  WHERE deleted_at IS NULL
), checks AS (
  SELECT id, status, age_s, CASE
    WHEN status = 'error' THEN 'error'
    WHEN status IN ('draft','published','archived') THEN NULL
    WHEN status IS NULL OR status NOT IN
      ('building','queued','generating','imaging','uploading','collecting') THEN 'unknown'
    WHEN age_s IS NULL THEN 'invalid'
    WHEN age_s < 0 THEN 'future'
    WHEN age_s >= 1800 THEN 'stale'
  END AS reason
  FROM observed
)
SELECT id, status, age_s, reason FROM checks
WHERE reason IS NOT NULL ORDER BY age_s DESC, id;
```

Scope the query to the active workload in a shared database. Review historical failures separately and retain their disposition. Treat failed queries, unparsed results and missing permissions as unknown health.

## Corroborate the result

- Confirm the scheduled run finished within its configured interval plus an explicit grace period. Inspect its actual outcome.
- Check the Workflow status, queue age and backlog. Differentiate expected waits from failed or stalled steps.
- Require a recent successful end-to-end canary and confirm the serving revision. Use fresh checks for the same scope and time window.

```js
export function assess(rows, checks) {
  if (!Array.isArray(rows) || rows.length) throw Error('Review pipeline findings');
  for (const key of ['cron', 'workflow', 'canary', 'release']) {
    if (checks?.[key] !== true) throw Error('Unconfirmed ' + key);
  }
  return 'ready';
}
```

Readiness is advisory. Recheck state and acquire the normal job lease before dispatch.

## Diagnose and repair

1. Inspect the current table definition, migration history and rejected writes. Reproduce each allowed transition against a disposable fixture and verify the persisted state.
2. Budget elapsed time across work, waits, retries and backoff. At the deadline record the unresolved outcome, stop polling and notify the owner once.
3. Compare the scheduled observer’s threshold with the actual job budget. Check clock skew and unrelated updates that could conceal stalled progress.
4. Verify failure notification delivery independently. Inspect quota, storage and runtime events for the last successful step.
5. For a constraint change use the owning repository’s migration tooling. Preserve dependent rows, indexes, triggers and views. Verify row counts, foreign keys and rollback on a local copy before an authorized release.

D1 enforces foreign keys. Deferral delays checks and can still allow cascading actions. Rehearse restoration and record the recovery point separately.

## Recover and monitor

Use the supported operator retry for a confirmed failed job after reconciling side effects. Keep its operation identity stable. Monitor to a bounded deadline and verify the published revision and user-visible result. Escalate an unknown outcome instead of creating another job.

## Historical note

The May 2026 incident report attributed four stalled sites to a status constraint mismatch, an ineffective timeout and missing notifications. Treat those as hypotheses for a new incident. Confirm the current schema, job history and alert delivery each time.
