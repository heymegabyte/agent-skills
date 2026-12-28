# Webhook Receiver Architecture — implementation reference

Use the [D1 schema and vendor verification rules](../rules/webhook-receiver-architecture.md) with these parameterized D1 statements.
The inbox is the durable work source. A receiver and a separate recovery-capable consumer are both required.

## Hono Route Shape

- Accept a bounded request on an explicit provider endpoint. Verify the exact vendor representation before consuming application fields.
- Validate the envelope and authorized account mapping. Reject missing identity instead of inventing an event ID.
- Extract an immutable, minimized work object. Include the stable business operation key and any version needed for ordering.
- Return the provider’s success response after durable acceptance. For callbacks expecting immediate instructions, use a separate synchronous route.

## Generalized Handler Core

Bind provider, scope, event ID, event type, validated work JSON and current epoch milliseconds in that order.
Use D1 prepared statements with `.bind(...)` and read the returned rows.

```sql
INSERT INTO webhook_events
  (provider, scope, event_id, event_type, work, received_at, available_at)
VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6)
ON CONFLICT (provider, scope, event_id) DO NOTHING
RETURNING id;
```

- One returned ID means new work. An empty successful result means a conflict on that exact key.
- Read the existing receipt from the primary on conflict. Confirm equivalent type and immutable business intent before acknowledging.
- Investigate mismatches without overwriting the original. Surface database errors as failures. Never acknowledge solely because an insert threw.
- An optional wake-up can reduce latency. The consumer must independently discover due work if the wake-up fails.

## Claim work

Bind a fresh unique lease token, an expiry later than now and the current time. One atomic statement chooses one eligible row.

```sql
UPDATE webhook_events
SET status = 'processing', lease_id = ?1, lease_until = ?2, attempts = attempts + 1
WHERE id = (
  SELECT id FROM webhook_events
  WHERE (status = 'pending' AND available_at <= ?3)
     OR (status = 'processing' AND lease_until <= ?3)
  ORDER BY available_at, id LIMIT 1
)
RETURNING id, provider, scope, event_id, event_type, work, attempts, lease_id;
```

No row means no work was claimed. Parse the stored work against its schema again. Before an external call, confirm ownership and remaining lease time.
Use a bounded attempt budget including crash recovery. Quarantine over-budget claims before repeating any side effect.

## Complete and recover

A lease controls local ownership only. Reuse the same downstream idempotency key across claims. For unknown outcomes, reconcile with the provider.
If the provider cannot confirm the outcome, hold the item for review instead of repeating a potentially destructive effect.

Bind completion time, row ID and the current claim token. A stale worker must treat zero returned rows as lost ownership.

```sql
UPDATE webhook_events
SET status = 'processed', processed_at = ?1, lease_id = NULL, lease_until = NULL
WHERE id = ?2 AND status = 'processing' AND lease_id = ?3 AND lease_until > ?1
RETURNING id;
```

## Reschedule or quarantine

Bind a controlled outcome, next eligible time, row ID and claim token. Use pending only for confirmed retryable failures.
Use ignored for intentionally unsupported events and dead_lettered for exhaustion or unresolved effects. Log a safe reason code.

```sql
UPDATE webhook_events
SET status = ?1, available_at = ?2, lease_id = NULL, lease_until = NULL
WHERE id = ?3 AND status = 'processing' AND lease_id = ?4
  AND ?1 IN ('pending', 'dead_lettered', 'ignored')
RETURNING id;
```

A successor changes the token and fences out old writers. On zero returned rows, stop and reread current state.
Restrict manual recovery to authorized operators who can verify the original effect and record the decision.

## Verification

- Use isolated test endpoints, test credentials and synthetic tenant data. Confirm provider SDK verification with known valid and modified fixtures.
- Test concurrent duplicates, cross-tenant ID reuse, invalid schemas, missing identifiers and storage failure before acknowledgment.
- Interrupt execution after insertion and after downstream success. Verify restart recovery, one business effect and rejection of stale completion.
- Check out-of-order transitions, bounded retry, dead-letter visibility and authorized recovery. Confirm logs contain no raw input or credentials.
