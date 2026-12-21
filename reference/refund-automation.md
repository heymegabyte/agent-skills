# Refund automation and dispute review

Use the schema and authorization rules in [Payments](../rules/payments.md). These checkout examples illustrate local state transitions. They grant no financial authority. Run `node --test tests/refund-examples.test.mjs` from the repository root with Node 24.

## Verify intake and reserve work

- Verify the [Stripe signature](https://docs.stripe.com/webhooks) or [Square signature](https://developer.squareup.com/docs/webhooks/step3validate) over the original body before trusting fields. Bind the event to the expected account, endpoint and mode.
- Persist the event ID with durable processing work before acknowledging delivery. A dispute ID can recur in multiple events. Fetch current state when deliveries arrive out of order.
- Reserve a stable operation key for the intended effect, target and business request. Use separate keys for legitimate partial refunds. Reserve `refund:` for cash refunds and `receipt:` for notifications.
- Fingerprint immutable validated inputs including payment, currency and minor-unit amount. Reject changed inputs under an existing key. Recheck authority before dispatch, including retries.
- Serialize competing decisions for one payment. Reserve the remaining refundable balance atomically across different operation keys. A claim for one key alone cannot prevent over-refunding.

## Claim one refund

Use [bound parameters](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) in source, account, mode, operation key and fingerprint order. Validate each value against trusted records. Only the worker that changes exactly one row may continue.

```sql
UPDATE payment_operations
SET state = 'claimed'
WHERE source = ? AND account_id = ? AND mode = ?
  AND operation_key = ? AND request_fingerprint = ?
  AND operation_key GLOB 'refund:?*'
  AND state = 'pending' AND provider_id IS NULL;
```

- On zero changes, inspect the scoped row. Reject collisions and reconcile prior claims. Never assume a dropped response means the provider failed.
- Persist the provider refund ID as soon as known. Record uncertain outcomes and monitor abandoned claims. Query provider state before deciding whether another attempt is safe.
- For [Stripe POST retries](https://docs.stripe.com/api/idempotent_requests) reuse the original key and parameters within its retention window. Follow [Square endpoint rules](https://developer.squareup.com/docs/build-basics/common-api-patterns/idempotency). Reconcile expired keys before retry.
- Mark success only for a confirmed successful refund. Distinguish pending, failed and canceled states. Handle later corrections without silently overwriting the audit trail.

## Review disputes before deciding

- Pause concurrent refunds. Verify the merchant mandate, provider, account, payment, currency, amount, prior outcome, response eligibility and deadline. Escalate missing facts immediately.
- The local ceiling for authorized concessions is USD 25.00 inclusive. A smaller amount still requires authority. Route other currencies and exceptions to review.
- For Stripe, [closing a dispute](https://docs.stripe.com/api/disputes/close) concedes it irreversibly. To challenge, [stage verified evidence](https://docs.stripe.com/api/disputes/update) with `submit: false`. Use uploaded file IDs where required.
- For Square, check the [current dispute state](https://developer.squareup.com/docs/disputes-api/process-disputes) before [acceptance](https://developer.squareup.com/reference/square/disputes-api/accept-dispute). For a challenge, upload evidence and review it before authorized submission.
- Never invent usage or fulfillment facts. Record the final decision and reconcile the provider outcome after any lost acknowledgement.

## Separate cancellation, credit and cash

1. Verify the paid invoice, original payment, service dates and each affected subscription item. Apply the local 30-day policy only where the contract and applicable requirements allow.
2. [Preview prorations](https://docs.stripe.com/billing/subscriptions/prorations) and resolve unpaid invoices, existing credits and mixed periods. Review the [cancellation timing](https://docs.stripe.com/billing/subscriptions/cancel) separately.
3. Compute eligible unused value from settled items. The [invoice amount due](https://docs.stripe.com/api/invoices/object) represents a collection amount. Never turn it into a refund by taking its absolute value.
4. Verify original currency and remaining refundable amount after prior refunds, credits and reservations. Prevent a credit and cash reimbursement for the same unused service.
5. Track each [Stripe refund](https://docs.stripe.com/refunds) or [Square refund](https://developer.squareup.com/docs/refunds-api/overview) by its own ID. A cancellation acknowledgement alone cannot confirm a cash refund.

## Queue a receipt after confirmation

Use the same five bindings as the claim. Persist confirmed success and enqueue the receipt in one [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/). Check both results and reconcile unexpected zero changes. Use a trusted, validated provider refund ID.

```sql
INSERT INTO payment_operations
  (source, account_id, mode, operation_key, request_fingerprint)
SELECT source, account_id, mode, 'receipt:' || provider_id, request_fingerprint
FROM payment_operations
WHERE source = ? AND account_id = ? AND mode = ?
  AND operation_key = ? AND request_fingerprint = ?
  AND operation_key GLOB 'refund:?*'
  AND state = 'succeeded' AND length(trim(provider_id)) > 0
ON CONFLICT (source, account_id, mode, operation_key) DO NOTHING;
```

- Replays share one receipt row per scoped refund ID. Check its fingerprint on conflict. Escalate mismatches. Never send directly from a webhook retry.
- A separate consumer claims pending receipts conditionally. Recheck refund status and recipient authorization. Format [currency units](https://docs.stripe.com/currencies) correctly and escape dynamic content.
- Send through [Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email-api.html) with a verified identity. Record the message ID and [delivery events](https://docs.aws.amazon.com/ses/latest/dg/monitor-using-event-publishing.html). Keep addresses and sensitive details out of logs.
- Reconcile uncertain sends before retrying. A unique outbox row cannot guarantee exactly one external delivery. Alert on stale claims, bounces and exhausted retries.

## Offline verification boundaries

The tests execute both statements with SQLite against the published schema. They exercise replay, scope isolation and partial refunds. Separately qualify real provider adapters, concurrent balance reservations, D1 transaction behavior and email delivery in authorized test environments.
