---
name: "Webhook System"
version: "2.1.0"
updated: "2026-12-21"
description: "Verify Stripe, Clerk and GitHub deliveries, persist a D1 inbox, and reconcile customer webhooks through Cloudflare Queues."
---

# Webhook System

## Authenticate before accepting work

- Register separate HTTPS POST routes. Bind the provider, signing secret, account and environment to a trusted endpoint configuration.
- Bound request size before buffering. Read the body once. Never parse and reserialize before signature verification.
- For [Stripe](https://docs.stripe.com/webhooks/signature), use the installed SDK's asynchronous verifier on Workers. Supply the raw body, Stripe-Signature and endpoint secret. Keep timestamp checks enabled.
- For [Clerk](https://clerk.com/docs/reference/backend/verify-webhook), import `verifyWebhook` from `@clerk/backend/webhooks`. In Hono, await `verifyWebhook(c.req.raw, { signingSecret: c.env.CLERK_WEBHOOK_SIGNING_SECRET })` before reading event data.
- For [GitHub](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries), verify X-Hub-Signature-256 against the raw bytes with the official SDK. Check installation and repository scope against trusted mappings.
- Reject missing or invalid signatures before dispatch. Return a server error for missing verifier configuration. Never log secrets or raw payloads.
- Validate verified payloads with event-specific Zod schemas. Allowlist event types and actions. Acknowledge intentionally ignored verified events without effects.

## Durable D1 inbox

Use the Stripe event ID, verified Clerk message ID (`svix-id`), or GitHub delivery ID. Transport headers alone cannot authorize effects. Include environment and tenant in the account key.

```sql
CREATE TABLE webhook_inbox (
  source TEXT NOT NULL,
  account TEXT NOT NULL,
  event_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  work_json TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  lease TEXT,
  lease_until INTEGER,
  completed_at INTEGER,
  PRIMARY KEY (source, account, event_id)
);
CREATE INDEX inbox_ready ON webhook_inbox(lease_until, received_at)
  WHERE completed_at IS NULL;
```

Bind a minimal validated work item and integer Unix seconds with D1 prepared statements. The unique insert is the admission decision.

```sql
INSERT INTO webhook_inbox(source, account, event_id, kind, work_json, received_at)
VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(source, account, event_id) DO NOTHING;
```

- Return 2xx after commit, including a duplicate with zero changes. Return 5xx on storage failure. Monitor missed deliveries and arrange GitHub redelivery explicitly.
- A dispatcher scans unfinished rows in bounded batches. A queue notification can wake the dispatcher. Preserve the scan to recover lost notifications.
- Acquire a fresh unique lease token with an expiry. Only the worker changing one row may proceed. Renew long leases conditionally or stop.

```sql
UPDATE webhook_inbox SET lease = ?, lease_until = ?
WHERE source = ? AND account = ? AND event_id = ?
  AND completed_at IS NULL AND (lease_until IS NULL OR lease_until <= ?);
```

Scope effects to the business operation. A retry can follow a successful external effect. Reconcile by stable operation ID before repeating it.

```sql
UPDATE webhook_inbox SET completed_at = ?, lease = NULL, lease_until = NULL
WHERE source = ? AND account = ? AND event_id = ?
  AND completed_at IS NULL AND lease = ?;
```

- Require one changed row for completion. A replaced lease cannot complete another worker's claim.
- Use [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) for related SQL writes. Guard each dependent write because zero changed rows do not roll back a batch.
- Keep completed identifiers beyond the provider replay window and local recovery period. Purge sensitive work data earlier where possible. Retain pending work and alert on repeated failures.

## Event handlers and registration

- For [Checkout](https://docs.stripe.com/checkout/fulfillment), handle `checkout.session.completed` and delayed payment outcomes. Retrieve the session and line items. Validate payment state, amount, currency and the server-side order binding.
- Deduplicate fulfillment by account and Checkout Session ID. Pending payment grants no paid entitlement. Handle asynchronous failure separately.
- Reconcile subscription and invoice notifications against current provider state. Map customers through stored identifiers. Queue receipts separately from entitlement changes.
- For Clerk, key upserts by instance and user ID. Resolve the primary address by its ID, allow missing fields and prevent stale updates from reviving deleted users.
- Subscribe only to required events. Separate local CLI forwarding secrets from dashboard secrets. Test forwarding against isolated accounts and local routes.

## Outbound customer webhooks

Expose a versioned event catalog at `GET /api/webhooks/events` with redacted examples, schemas, signing instructions and replay semantics. Distinguish deletion events from full profiles.

```sql
CREATE TABLE webhook_endpoints (
  org_id TEXT NOT NULL, id TEXT NOT NULL,
  url TEXT NOT NULL, secret_ref TEXT NOT NULL,
  active INTEGER NOT NULL CHECK (active IN (0,1)),
  PRIMARY KEY (org_id, id)
);
CREATE TABLE webhook_deliveries (
  org_id TEXT NOT NULL, endpoint_id TEXT NOT NULL, event_id TEXT NOT NULL,
  state TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_status INTEGER,
  PRIMARY KEY (org_id, endpoint_id, event_id),
  FOREIGN KEY (org_id, endpoint_id) REFERENCES webhook_endpoints(org_id, id)
);
```

1. Authorize endpoint management per organization. Store explicit event subscriptions separately. Persist the immutable event and delivery intents with the domain change.
2. Queue identifiers only. On every attempt recheck tenant, destination version, active status and subscription. Cancel obsolete deliveries.
3. Enforce [destination restrictions](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) at connection time. Require approved public HTTPS destinations and disable redirects.
4. Use [Standard Webhooks](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md) with a managed per-endpoint secret. Preserve message ID and payload across retries. Sign each attempt with a fresh timestamp.
5. Bound request duration. Persist attempt number, status and sanitized outcome before acknowledging. Treat 2xx as acceptance. Reconcile uncertain outcomes and require receiver deduplication.
6. Retry transient failures with bounded backoff and jitter. Honor applicable Retry-After. Record permanent failures durably. Alert on dead letters and replay only after reconciliation.

## Queue configuration and tests

Provision both queues before binding. Configure a monitored dead-letter destination. A consumer must explicitly retry failed messages when catching errors.

```toml
[[queues.producers]]
queue = "outbound-webhooks"
binding = "WEBHOOK_QUEUE"

[[queues.consumers]]
queue = "outbound-webhooks"
max_batch_size = 10
max_retries = 5
dead_letter_queue = "outbound-webhooks-failed"
```

- Use SDK test signatures on exact request bytes. Alter a byte and confirm rejection with no writes.
- Race duplicate deliveries. Confirm one durable item per account and one effect per business operation.
- Test delayed payments, missing Clerk email, lease expiry, stale completion and a crash between external success and local acknowledgement.
- Simulate endpoint deactivation, tenant mismatch, throttling, timeout, permanent rejection and dead-letter recovery without live deliveries.
