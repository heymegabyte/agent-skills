# Verified deletion requests

Apply the [compliance rule](../rules/compliance.md) before execution. This is a workflow design and a testable D1 completion check. Provider adapters must be verified against each project’s configured accounts.

## Intake and authority

1. Record the received time and deadline. Require an explicit, authorized confirmation tied to the authenticated tenant, stable subject ID, request ID and intended scope.
2. On the web, validate the [Turnstile token on the server](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Independently verify account ownership. Protect state-changing actions from cross-site requests.
3. Treat inbound email as unverified intake. Use a short-lived, single-use confirmation tied to the original request and verified contact channel. Return a neutral response to avoid disclosing account existence.
4. Review applicable grounds, exceptions and holds. Stop on ambiguous identity or scope. Never resolve a later retry from an email address that could have been reassigned.
5. Freeze a reviewed plan before dispatch. Prevent new writes for the subject as appropriate. Record provider targets and receipt contact in a restricted, expiring operational store, separate from the audit record.

## Request ledger

Use opaque, server-generated identifiers. The example assumes a trusted service that registers the exact required step names in a [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) with the request and a durable dispatch record. Never accept a client-provided step count or result.

```sql
CREATE TABLE deletion_audit (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  requested_at INTEGER NOT NULL DEFAULT (unixepoch()),
  expected_steps INTEGER NOT NULL CHECK (typeof(expected_steps)='integer' AND expected_steps > 0),
  status TEXT NOT NULL CHECK (status IN ('pending','running','failed','blocked','complete')),
  completed_at INTEGER,
  PRIMARY KEY (tenant_id, id),
  CHECK ((status='complete') = (completed_at IS NOT NULL))
);
CREATE TABLE deletion_steps (
  tenant_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  step TEXT NOT NULL,
  outcome TEXT NOT NULL CHECK (outcome IN ('pending','failed','confirmed')),
  PRIMARY KEY (tenant_id, request_id, step),
  FOREIGN KEY (tenant_id, request_id) REFERENCES deletion_audit(tenant_id, id)
);
```

- The dispatcher reads committed plans and starts a [Workflow instance](https://developers.cloudflare.com/workflows/build/workers-api/) with a globally unique run ID and opaque request coordinates. Reconcile uncertain creation before retrying.
- Resolve the immutable plan by tenant and request. Check the exact step set, target bindings and existing outcomes before moving from pending to running. Limit worker writes to outcome updates for registered steps.
- Use [durable steps](https://developers.cloudflare.com/workflows/build/rules-of-workflows/) for independently repeatable operations. Apply bounded retries only when safe. Reconcile an uncertain result before any repeat mutation.
- Record a confirmed outcome only after checking the intended account, resource and provider-specific response. A queued job needs terminal confirmation. Inspect each result when a batch partially succeeds.

## Dependency order

| Operation | Verification |
| --- | --- |
| Auth | Revoke each verified [Clerk session](https://clerk.com/docs/reference/backend/sessions/revoke-session) where applicable and confirm access is blocked. |
| KV and R2 | Inventory all pages under the exact tenant and subject prefix. Follow [KV cursors](https://developers.cloudflare.com/kv/api/list-keys/) even on empty pages and [R2 continuation](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/). Recheck after propagation. |
| Vectorize | Use the stored [vector identifiers](https://developers.cloudflare.com/vectorize/reference/client-api/) for all documents and chunks. Confirm removal before closing the step. |
| Billing | Review legal obligations and subscription effects before any [Stripe](https://docs.stripe.com/api/customers/delete) or [Square](https://developer.squareup.com/reference/square/customers-api/delete-customer) customer action. Verify provider account and stored customer ID first. |
| Communications | Use the verified [listmonk subscriber ID](https://listmonk.app/docs/apis/subscribers/). Keep suppression and erasure decisions separate. Never interpolate requester text into a query. |
| Analytics | Follow the approved [PostHog deletion process](https://posthog.com/docs/privacy/data-deletion) for the correct project and subject, including event history where applicable. |
| Error reporting | Use the approved event-data privacy process. [Sentry member removal](https://docs.sentry.io/api/organizations/delete-an-organization-member/) changes staff access and must never serve as customer erasure. |
| Application records | After reconciling dependencies, delete eligible tenant-scoped child rows before parents. Retain necessary provider identifiers until verification. Check for remaining records. |

## Completion and notification

Check the original plan, absence of unresolved holds and provider readbacks first. Bind tenant ID and request ID in that order. The count check detects missing rows but cannot authenticate a substituted step or provider receipt.

```sql
UPDATE deletion_audit AS a
SET status = 'complete', completed_at = unixepoch()
WHERE a.tenant_id = ? AND a.id = ? AND a.status = 'running'
  AND a.expected_steps = (
    SELECT count(*) FROM deletion_steps AS s
    WHERE s.tenant_id = a.tenant_id AND s.request_id = a.id
  )
  AND NOT EXISTS (
    SELECT 1 FROM deletion_steps AS s
    WHERE s.tenant_id = a.tenant_id AND s.request_id = a.id
      AND s.outcome <> 'confirmed'
  );
```

- Require exactly one changed row for a new completion. On zero changes, read the request state. Do not emit another success notification.
- Persist notification work transactionally or reconcile completed requests against a durable outbox keyed by tenant and request. Retry delivery independently of deletion.
- Explain the dates, actual scope, justified exceptions and dispute channel. Track [SES delivery events](https://docs.aws.amazon.com/ses/latest/dg/monitor-sending-activity-using-notifications.html) separately from send acceptance.
- Restrict access and expire operational data and ledger entries under the [retention policy](pii-handling-discipline.md). Reapply approved erasures on restore before reopening access.
