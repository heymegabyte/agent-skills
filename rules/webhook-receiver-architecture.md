---
last_reviewed: 2026-06-29
superseded_by: null
name: "webhook-receiver-architecture"
priority: 2
pack: "backend"
triggers:
  - "webhook"
  - "webhook handler"
  - "signature verification"
  - "idempotency"
  - "stripe webhook"
  - "square webhook"
  - "github webhook"
  - "resend webhook"
  - "twilio webhook"
paths:
  - "concern:hono-stack"
  - "concern:cloudflare-workers"
  - "src/worker/routes/webhooks/**"
  - "workers/*/src/routes/webhooks/**"
---

# Webhook Receiver Architecture

Receive asynchronous notifications on Workers with Hono and D1. Use a durable inbox for work that must survive a disconnected client or a stopped isolate.

## Core invariants (never violate)

- Bound the request before buffering it. Authenticate against the endpoint’s configured provider and environment before application writes.
- Validate the verified envelope and derive the tenant from an authorized account mapping. Reject invalid or unmapped events without dispatch.
- Commit enough validated data to recover the effect. A hash alone cannot recover work. Acknowledge only after the durable write succeeds.
- Synchronous callbacks that expect a body, such as TwiML requests, require their own response contract.

## D1 Schema

Use this as a new schema. For a deployed table, migrate explicitly and reconcile existing receipts before cutover.

```sql
CREATE TABLE webhook_events (
  id INTEGER PRIMARY KEY,
  provider TEXT NOT NULL,
  scope TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  work TEXT NOT NULL CHECK (json_valid(work)),
  received_at INTEGER NOT NULL,
  available_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','processed','dead_lettered','ignored')),
  lease_id TEXT,
  lease_until INTEGER,
  processed_at INTEGER,
  UNIQUE (provider, scope, event_id)
);
CREATE INDEX webhook_due ON webhook_events (status, available_at, id);
CREATE INDEX webhook_expiry ON webhook_events (status, lease_until);
```

- Use integer epoch milliseconds and a stable scope encoding tenant, environment, provider account and logical subscription.
- Retain deduplication keys through recovery and redelivery windows. Minimize work data and apply deletion and access controls to backups too.

## Generalized Handler Core

- Use the atomic insert and guarded transitions in [the receiver reference](../reference/webhook-receiver-architecture.md).
- Acknowledge a matching durable receipt without repeating effects. Investigate conflicting content under the same identity.
- If storage fails, respond with an appropriate failure and alert. Reconcile missed events independently where providers do not retry.
- Keep an internal recovery path for dead letters. Require authorized review, record the operator and reuse the original effect key.

## Hono Route Shape

- Mount each provider on a fixed endpoint. Keep generic body parsers away from signed routes.
- Retain the exact bytes and external URL required by the provider. Decode form parameters only as its verifier requires.
- Require approved SDK verification, schema validation and account checks before the inbox insert.

## Per-Vendor Signature Verification

### Stripe

Use the endpoint secret, unmodified body and complete `Stripe-Signature` header with Stripe’s SDK. Keep timestamp tolerance enabled and clocks synchronized.
Deduplicate by event ID and separately guard the business transition. Delivery order is not guaranteed.

### Square

Use the configured public notification URL, signature key, exact request body and `X-Square-Hmacsha256-Signature` with Square’s helper.
Deduplicate by event ID. A fixed six-hour cutoff on creation time can reject valid retries.

### GitHub

Use the webhook secret to verify the original body against `X-Hub-Signature-256`. Require the event and delivery headers for routing.
The body signature does not authenticate arbitrary headers. Validate the installation, repository and action and guard effects by resource state.

### Resend (Svix)

Use the Resend verifier with the endpoint secret, raw body and complete `svix-id`, `svix-timestamp` and `svix-signature` values.
Keep freshness checks active. Deduplicate using the verified message ID.

### Twilio

Use the official validator with `X-Twilio-Signature`, auth token and exact public URL including query parameters.
Pass all form parameters for form callbacks or use the JSON body validation path with the original body and `bodySHA256` where applicable.
A message or call SID may have multiple status updates. Use the documented event identity or an explicit transition key.

## Retry + Backoff Strategy

- An active consumer must claim due rows and recover expired leases. Monitor the oldest pending receipt and dead letters.
- Retry transient failures with bounded exponential backoff and jitter. Reconcile unknown outcomes before repeating external writes.
- If using Queues to wake consumers, retain the inbox for missed notifications. Configure retries and a dead-letter queue for the transport separately.

## Replay-Attack Prevention Matrix

| Provider | Delivery guard | Additional check |
|---|---|---|
| Stripe | Signed timestamp and event ID | Resource transition |
| Square | Verified event ID | Subscription and account |
| GitHub | Delivery ID | Signed resource and current state |
| Resend | Signed timestamp and message ID | Endpoint scope |
| Twilio | Callback-specific identity | Distinct allowed status transitions |

## Wrangler bindings required

Bind D1 as `DB` for the sample. Set only the secrets for enabled providers through the approved secret store.
Configure callback URLs separately from credentials. Verify all bindings per environment. Never commit signing material.

## Rate Limiter

Apply size and capacity controls before expensive work. Tune limits for legitimate shared provider egress and bursts.
Cloudflare rate limits apply locally. Use durable coordination for strict quotas.

## Observability

Record scoped opaque correlators, safe event categories, transitions, queue age and processing latency.
Alert on stalled consumers, repeated verification failures and reconciliation gaps. Omit raw bodies, signatures, URLs with parameters and secrets.
