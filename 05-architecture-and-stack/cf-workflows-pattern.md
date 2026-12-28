---
name: "cf-workflows-pattern"
priority: 2
pack: "architecture"
triggers:
  - "workflow"
  - "durable execution"
  - "background job"
  - "step.do"
  - "long running"
paths:
  - "**/workflows/**"
---

# Cloudflare Workflows

## Select durable work

- Use Workflows for checkpointed Worker operations, approval gates, ingestion and long waits. Compare [other background jobs](background-jobs-and-workflows.md) before replacing an existing engine.
- Give a tenant-specific operation one immutable, globally unique request ID. Store the tenant, approved scope, request revision, expiry and current decision in the application. Keep the Workflow payload small.
- Check [current limits](https://developers.cloudflare.com/workflows/reference/limits/) for the account and plan. Waiting instances can queue on resumption. Idle time uses no active CPU, but [storage and step charges](https://developers.cloudflare.com/workflows/reference/pricing/) can apply.
- Use serializable results. JavaScript steps can return a `ReadableStream<Uint8Array>` for larger binary results. Instance storage limits still apply. Return R2 references for long-lived artifacts.

## Record the operation

The following new D1 tables model an approved export handoff. Use a reviewed migration. The application owns the request and sets its decision only after checking feature availability, identity, scope and the current revision.

```sql
CREATE TABLE export_requests (
  request_id TEXT PRIMARY KEY NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('pending','approved','rejected','cancelled')),
  expires_at INTEGER NOT NULL
) STRICT;
CREATE TABLE export_outbox (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES export_requests(request_id)
) STRICT;
```

- Resolve the application request before creating an instance. Use the server-assigned ID from the persisted request. Never repurpose a completed ID for a different operation.
- Save the next block as `review.js`. Only the documented duplicate-instance error permits lookup of an existing instance. Confirm that its state matches the intended operation before reporting success.

```js
function validateId(id) {
  if (typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(id)) throw Error('Invalid request ID');
}

export async function startExport(binding, requestId) {
  validateId(requestId);
  try {
    return await binding.create({ id: requestId, params: { requestId } });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('(instance.already_exists)')) throw error;
    return binding.get(requestId);
  }
}

const reviewType = 'export-review';

export async function sendDecision(binding, requestId, decision) {
  validateId(requestId);
  if (decision !== 'approved' && decision !== 'rejected') throw Error('Invalid decision');
  const instance = await binding.get(requestId);
  await instance.sendEvent({ type: reviewType, payload: { requestId, decision } });
}

export async function approveExport(requestId, step, enqueue) {
  validateId(requestId);
  const event = await step.waitForEvent('await-review', { type: reviewType, timeout: '24 hours' });
  const payload = event.payload;
  if (payload?.requestId !== requestId) throw Error('Mismatched request');
  if (payload.decision === 'rejected') return { state: 'rejected' };
  if (payload.decision !== 'approved') throw Error('Invalid decision');
  return step.do('queue-export', {
    retries: { limit: 3, delay: '5 seconds', backoff: 'exponential' },
    timeout: '1 minute',
  }, () => enqueue(requestId));
}

export async function enqueueApproved(db, id) {
  validateId(id);
  const insert = db.prepare(
    "INSERT INTO export_outbox(request_id) SELECT request_id FROM export_requests " +
    "WHERE request_id = ? AND decision = 'approved' AND expires_at > unixepoch() " +
    "ON CONFLICT(request_id) DO NOTHING"
  ).bind(id);
  const check = db.prepare('SELECT request_id FROM export_outbox WHERE request_id = ?').bind(id);
  const [, result] = await db.batch([insert, check]);
  return { state: result.results.length ? 'queued' : 'ineligible' };
}
```

- Call `startExport(env.EXPORT_WORKFLOW, requestId)` after validating the operation. Reconcile an ambiguous create response with `get` and `status`. Record the instance and return a pending outcome.
- After the authorized reviewer commits the decision, call `sendDecision` with the stored ID and decision. Use a durable delivery intent for recovery. The event type is shared with the wait. The step name identifies its checkpoint.
- A Cloudflare wait timeout throws. The example propagates that failure. Reconcile expired requests and delivery failures explicitly. A late approval requires a fresh eligible request.
- The batch atomically records at most one intent for an eligible request. A replay reports a prior handoff even if eligibility later changes. Keep the receipt. Before performing the export, the consumer must recheck eligibility and deduplicate the external effect.

## Bind the Worker

Add the named class export to the existing Worker entry module. Validate the incoming payload with the shared schema before dispatch. The helper checks the ID again during execution.

```js
import { WorkflowEntrypoint } from 'cloudflare:workers';
import { approveExport, enqueueApproved } from './review.js';

export class ExportWorkflow extends WorkflowEntrypoint {
  async run(event, step) {
    return approveExport(event.payload.requestId, step, id => enqueueApproved(this.env.DB, id));
  }
}
```

Merge this fragment with the existing D1 binding named `DB` and the tested compatibility date. Generate binding types from the resulting configuration. Match `class_name` to the exported identifier.

```jsonc
{
  "workflows": [{
    "name": "reviewed-export",
    "binding": "EXPORT_WORKFLOW",
    "class_name": "ExportWorkflow"
  }],
  "observability": {
    "enabled": true,
    "traces": { "enabled": true }
  }
}
```

## Delays and recovery

- Give every wait a stable name, for example `await step.sleep('wait-for-follow-up', '1 day')`. Recheck mutable eligibility after waking. Use a new operation ID for a new occurrence.
- Keep branching deterministic between steps. Put I/O and time-dependent work in named steps. Configure retries per dependency and use `NonRetryableError` for known permanent errors inside steps.
- Preserve completed step identities across compatible releases. Test in-flight instances against any code change. Keep prior bindings and a recovery plan until affected runs finish.
- Trace sampling and external export are separate settings. Verify the destination and inspect instance status, logs, attempts and queue age without logging private payloads.
- Use the [Workers Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/#workflows) to test bindings and waits. Exercise duplicates, rejection, mismatched decisions, timeout, revocation and a lost acknowledgment.
- On the running release verify the authorized business outcome and a negative control with synthetic data. A queued intent is only the handoff.
