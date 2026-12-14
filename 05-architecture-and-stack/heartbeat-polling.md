---
name: "heartbeat-polling"
description: "Observe durable container jobs from Cloudflare Workflows with replay-safe steps, bounded polling and verifiable artifacts."
updated: "2026-12-14"
---

# Observe long-running container jobs

## Choose a completion signal

- Prefer `step.waitForEvent` when the job can reliably notify the Workflow. Match the event type and operation ID, bound the wait and confirm the result against the job record. Use polling when callbacks are unavailable or for reconciliation.
- Check [Workflow limits](https://developers.cloudflare.com/workflows/reference/limits/) and per-attempt timeouts. Wall time, CPU, step count and persisted output are separate constraints. The non-stream step result limit is 1 MiB. Keep even smaller receipts when possible.
- Each durable sleep and status read needs a stable name. A replay can restart `run` and reuse successful step results. Keep network calls, randomness and clock reads inside steps.

## Persist the job before dispatch

Use one stable operation key for an approved run. Include the full scope and run identity. Send the same key and input digest on every retry. Reject a key reused with different inputs.

```sql
CREATE TABLE build_jobs (
  operation_key TEXT PRIMARY KEY NOT NULL CHECK (length(trim(operation_key)) > 0),
  job_id TEXT NOT NULL UNIQUE CHECK (length(trim(job_id)) > 0),
  input_hash TEXT NOT NULL CHECK (length(trim(input_hash)) > 0),
  deadline_ms INTEGER NOT NULL CHECK (deadline_ms > 0),
  state TEXT NOT NULL DEFAULT 'queued'
    CHECK (state IN ('queued','running','succeeded','failed','cancelled')),
  artifact_key TEXT,
  file_count INTEGER CHECK (file_count >= 0),
  CHECK (state <> 'succeeded' OR
    (length(trim(coalesce(artifact_key,''))) > 0 AND coalesce(file_count,0) > 0))
) STRICT;
```

- Treat this D1 schema as the job record. Enqueue through a durable outbox or equivalent recoverable handoff. A worker must claim the job conditionally and fence stale writes when replacing a worker. Reconcile abandoned claims and pending dispatches.
- Select a named container using the full stable identity. The same Durable Object can start another container after shutdown. Keep authoritative state, checkpoints and outputs outside process memory and temporary disk.
- A start request returns the existing or newly accepted job ID. A status read returns the recorded state. Only publish success after the output is durably stored. Reads must be repeatable and must preserve artifacts.

## Bound the observation loop

Use a validated plan fixed at intake. Supply an absolute Unix millisecond deadline, a positive interval in milliseconds and a poll count within the remaining Workflow budget. Call the helper once per Workflow run. Prefix step names if composing multiple observers.

The adapter binds the approved input and job deadline. Its `start`, `status` and `verify` methods accept an abort signal as their last argument. Validate service responses with the project's schema before returning them. Throw on transient transport errors. The example uses one retry per attempt group.

```js
export async function observe(step, job, plan, now = Date.now) {
  const { key, deadline, interval, maxPolls } = plan;
  if (typeof key !== 'string' || !key.trim() ||
      ![deadline, interval, maxPolls].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw Error('Invalid observation plan');
  }
  const config = { retries: { limit: 1, delay: '1 second' }, timeout: '15 seconds' };
  const expired = { state: 'deadline' };
  const valid = text => typeof text === 'string' && text.trim().length > 0 && text.length <= 1024;
  function call(name, operation) {
    return step.do(name, config, async () => {
      const remaining = deadline - now();
      if (remaining <= 0) return expired;
      const result = await operation(AbortSignal.timeout(Math.min(remaining, 10000)));
      if (now() >= deadline) return expired;
      return result;
    });
  }

  const started = await call('start', async signal => {
    const id = (await job.start(key, signal))?.id;
    return valid(id) ? { id } : { state: 'invalid_start' };
  });
  if (!started.id) return started;
  const id = started.id;
  for (let i = 0; i < maxPolls; i++) {
    const status = await call('status-' + i, async signal => {
      const row = await job.status(id, signal);
      switch (row?.state) {
        case 'queued':
        case 'running':
          return { state: row.state, remaining: deadline - now() };
        case 'cancelled':
        case 'failed':
          return { state: row.state };
        case 'succeeded':
          if (valid(row.key) && Number.isSafeInteger(row.files) && row.files > 0)
            return { state: 'succeeded', key: row.key, files: row.files };
      }
      return { state: 'invalid_status' };
    });
    if (status.state === 'succeeded') {
      return call('verify-result', async signal =>
        (await job.verify(id, status.key, status.files, signal)) === true
          ? status : { state: 'unverified' });
    }
    if (!['queued','running'].includes(status.state)) return status;
    if (i + 1 === maxPolls) return { state: 'poll_limit' };
    await step.sleep('wait-' + i, Math.min(status.remaining, interval));
  }
}
```

## Interpret time and outcomes

- With 120 immediate-first reads and 30-second intervals there are at most 119 sleeps. Requests, retries and scheduling add time. Enforce the job deadline in the service independently of the observation deadline.
- Pass the signal through to fetch and inspect HTTP status before using a body. Aborts and retries can outlast a deadline. On exhausted retries, reconcile the persisted record before deciding whether additional work is authorized.
- Only `succeeded` releases a verified artifact. `failed` and `cancelled` are recorded terminal job states. A deadline, poll limit, malformed response or unverified result leaves the actual outcome unresolved. Do not infer cancellation or launch a duplicate.

## Verify and retain results

- Have the job upload large output directly to R2. Verify the expected job, immutable key, digest, size, file count and required files against the manifest. A zero-file build fails this contract.
- Clean up after acknowledged downstream delivery and retention checks. Preserve evidence for retries and diagnostics. Record the operation, job ID, last observed state, age, retries and verification outcome.
- Exercise delayed acceptance, repeated starts, process restart, queued reads, late completion, cancellation, lost notification and missing artifacts. Confirm the replay returns the same job ID and skips previously completed effects.
- See [Workflow patterns](cf-workflows-pattern.md) and [background jobs](background-jobs-and-workflows.md) for orchestration choices.
