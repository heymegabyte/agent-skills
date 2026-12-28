---
name: "Background Jobs and Workflows"
description: "Select Cloudflare Workflows, Queues or Inngest v4. Verify event schemas, checkpointing, retries, replay, monitoring, fan-out, AI processing and realtime status."
updated: "2026-12-14"
---

# Background jobs and workflows

## Choose the owner of each operation

- Reuse the shared `@theme.tools/workflows` implementation where available. Give one engine responsibility for each retry boundary and retain the business operation ID across handoffs.
- Choose [Cloudflare Workflows](cf-workflows-pattern.md) for durable Worker steps, human decisions and long waits. Choose Inngest for an existing function fleet, typed events, fan-out or provider-managed steps.
- Use [Cloudflare Queues](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) to buffer bursts. Expect repeat deliveries and independent ordering. Store per-entity coordination in a Durable Object when ordering matters.
- For agent orchestration, identify what state survives a restart and which independent job owns long-running work. For approved D1 exports, track the export operation, store the artifact in R2 and verify a separate restore.
- Keep scheduled triggers for monitoring only. Use explicit authorized events for cleanup, data changes, exports, reports and campaigns. Use durable handoffs for required work that can outlive the request.

## Inngest TypeScript SDK v4

### Upgrade an existing integration

- Check the locked version against the [v4 migration guide](https://www.inngest.com/docs/reference/typescript/v4/migrations/v3-to-v4). Set `INNGEST_DEV=1` only for local development. Cloud mode requires signing configuration.
- Replace `EventSchemas` with per-event `eventType` helpers and runtime schemas. Put `triggers` in the first argument of `createFunction` and the handler second. Pass a function reference to `step.invoke`.
- Move signing and base URL configuration to the client. Revisit middleware hooks, Connect worker isolation and `gatewayUrl` where applicable. Exercise checkpointing and parallel steps under replay before migrating active jobs.
- Configure runtime bindings for the selected adapter. Hono handlers receive a context, while direct Worker handlers receive the fetch arguments. Use the [binding middleware](https://www.inngest.com/docs/examples/middleware/cloudflare-workers-environment-variables) for request-scoped dependencies.

### Invoice ingestion

- Verify the Stripe webhook against the original request body. Persist the event ID and pending operation together before returning success. Handle repeated and out-of-order notifications.
- Resolve the account from the verified integration. Normalize the invoice ID from the event object. Have the dispatcher publish `invoicePaid.create({ accountId, invoiceId })` and track acceptance separately from completion.
- Use this registration in an existing Hono app. Supply the shared `recordInvoice` adapter. Apply the project's flag and authorization checks before accepting work.

```ts
import { Inngest, eventType } from 'inngest';
import { serve } from 'inngest/hono';
import { z } from 'zod';
import { invoiceFunction } from './invoice.js';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const invoicePaid = eventType('billing/invoice.paid', {
  schema: z.strictObject({ accountId: id, invoiceId: id }),
});
const client = new Inngest({ id: 'billing-reconciliation' });
const functions = [invoiceFunction(client, invoicePaid, recordInvoice)];
app.on(['GET', 'PUT', 'POST'], '/api/inngest', serve({ client, functions }));
```

Save the next example as `invoice.js`. The writer must verify authoritative invoice and subscription state, apply only the intended account transition and persist its outcome with the unique operation key.

```js
export function invoiceFunction(client, trigger, recordInvoice) {
  const valid = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value);
  return client.createFunction(
    { id: 'record-paid-invoice', triggers: [trigger], retries: 3 },
    async ({ event, step }) => {
      const { accountId, invoiceId } = event.data;
      if (!valid(accountId) || !valid(invoiceId)) throw Error('Invalid invoice identity');
      const key = 'paid:' + accountId + ':' + invoiceId;
      return step.run('record-invoice', () => recordInvoice({ accountId, invoiceId }, key));
    },
  );
}
```

- Return a compact serializable outcome. When an acknowledgment is lost, return the previously committed result on replay. Never activate every subscription for a customer or initiate another charge from the paid event.
- Write follow-up intents in the same transaction as the transition. Reconcile ambiguous delivery outcomes before resending. Route transactional email through Amazon SES and approved bulk campaigns through Listmonk.

### Delays, waits and fan-out

- Give every step a stable ID. For onboarding, call `await step.sleep('wait-for-tips', '1d')`. Recheck activation, account state, consent and prior delivery inside the subsequent send step.
- Correlate `step.waitForEvent` with the exact request. An Inngest timeout returns `null`. Record expiry and stop or escalate. Confirm persisted decisions that may have arrived before the wait started.
- Page through stable item IDs in bounded batches. Use `step.sendEvent` with a distinct step ID per batch and a stable occurrence ID per item. Save the next cursor only after the handoff succeeds.
- Limit concurrency on the child function. Parent concurrency alone cannot bound downstream work. Track expected children and reconcile missing or failed outcomes before declaring the batch complete.

### Inference and realtime

- For approved product inference use a supported `step.ai.infer` model adapter and its provider-specific body, or `step.ai.wrap` for an existing SDK. Verify model access, cost, data handling and output schema first.
- Parallelize only independent steps. Validate and persist a result against its exact content revision. A paused invocation can still incur provider or platform costs. Keep internal engineering calls on the approved subscription path.
- Publish durable progress with `await step.realtime.publish('report-ready', topicRef, data)`. Define a typed topic reference for the authorized scope. Use `client.realtime.publish(topicRef, data)` for transient progress only.
- Scope subscribers to their permitted topics. Reconcile the client with persisted status on reconnect. A progress message cannot establish billing or delivery success.

## Monitoring schedules

- For Cloudflare Cron Triggers, an example Wrangler schedule is `[triggers]` with `crons = ["*/5 * * * *"]`. Times use UTC. Match `controller.cron` in the scheduled handler and await the health probe.
- Inngest v4 can use `triggers: [cron('0 9 * * *')]` with `cron` imported from `inngest`. Pick one scheduler per monitor. Track missing runs, overlaps, probe duration and alert deduplication.

## Queue delivery

Set up both queues and a consumer before enabling producers. Tune the illustrative batch and retry settings to the Worker limits and observed downstream capacity.

```toml
[[queues.producers]]
queue = "sync-items"
binding = "SYNC_ITEMS"

[[queues.consumers]]
queue = "sync-items"
max_batch_size = 10
max_batch_timeout = 5
max_retries = 3
dead_letter_queue = "sync-items-failed"
```

- Await `env.SYNC_ITEMS.send(item)` before reporting handoff. Validate the item and its business key at both ends. Await this helper from the Worker's queue handler.
- The injected `commit` must resolve only after durable acceptance or a recorded duplicate. Reject temporary failures. Record invalid payloads in an approved quarantine before acknowledging them.

```js
export async function consume(batch, commit) {
  for (const message of batch.messages) {
    try {
      await commit(message.body);
    } catch {
      message.retry();
      continue;
    }
    message.ack();
  }
}
```

## Failure handling and verification

- Inngest's default is four retries after the first attempt. The invoice example deliberately sets three. A failed step retries independently. Use the SDK's non-retryable error for permanent failures and handle exhausted attempts with `onFailure`.
- Inngest's event ID deduplication window is 24 hours. Keep durable operation records for the full business replay period. Reconcile provider state if an effect might have succeeded before a checkpoint.
- Set separate downstream, step and overall deadlines. Observe attempts, age, backlog, terminal failures and dead-letter depth. Record sanitized operation IDs. Avoid copying customer payloads into logs.
- Use `@inngest/test` and the local Dev Server for function registration and replay. Verify mixed queue outcomes, dead-letter handling, failed sends and duplicate deliveries with synthetic records before promotion.
- Verify the running release against recorded state, including a failed attempt and recovery. An accepted event or successful HTTP response alone cannot demonstrate completion.
