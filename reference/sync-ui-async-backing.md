# Save a note without premature success

This create-only example uses a durable work table. Run `node --test tests/async-save-guidance.test.mjs` in the checkout. Apply the [request boundary](fail-fast-build-fail-soft-prod.md) first. It supplies the authenticated tenant, actor, validated key and normalized note text.

## Store the intent

Use a fresh database for this illustration. Keep the operation row through the retry horizon. Apply the same access controls, retention and erasure policy to both copies of the text.

```sql
CREATE TABLE note_work (
  tenant TEXT NOT NULL, actor TEXT NOT NULL, request_id TEXT NOT NULL,
  body TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending'
    CHECK (state IN ('pending', 'saved', 'failed')),
  PRIMARY KEY (tenant, actor, request_id)
);
CREATE INDEX note_pending ON note_work(state);
CREATE TABLE notes (
  tenant TEXT NOT NULL, actor TEXT NOT NULL, request_id TEXT NOT NULL,
  body TEXT NOT NULL, PRIMARY KEY (tenant, actor, request_id)
);
```

Implement `reserve(scope, body)` with these two prepared statements in one awaited [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/). Bind tenant, actor and request ID in that order, then body for the insert only. Return the selected row from the second result.

```sql
INSERT INTO note_work (tenant, actor, request_id, body) VALUES (?, ?, ?, ?)
ON CONFLICT (tenant, actor, request_id) DO NOTHING;
```

```sql
SELECT body, state FROM note_work
WHERE tenant = ? AND actor = ? AND request_id = ?;
```

## Respond after storage

The body is the complete normalized input for this example. Compare every effect-bearing field if extending it. A scoped replay of the POST also serves as the status lookup.

```js
export async function accept(scope, body, reserve) {
  const key = scope[2];
  const reply = (state, status) => Response.json({ key, state }, {
    status, headers: { 'Cache-Control': 'no-store' }
  });
  let row;
  try {
    row = await reserve(scope, body);
  } catch {
    return reply('unknown', 503);
  }
  if (!row || typeof row.body !== 'string') return reply('unknown', 503);
  if (row.body !== body) return reply('conflict', 409);
  if (row.state === 'pending') return reply('pending', 202);
  if (row.state === 'saved') return reply('saved', 200);
  if (row.state === 'failed') return reply('failed', 422);
  return reply('unknown', 503);
}
```

## Process pending work

Run a recoverable dispatcher over pending rows. A queue message can accelerate processing. Keep polling for rows missed by dispatch. Validate the message and recheck applicable authority before writing.

Execute both statements in order in one D1 batch with the same scoped bindings. A uniqueness failure rolls back the batch. A duplicate delivery after completion selects no pending work.

```sql
INSERT INTO notes (tenant, actor, request_id, body)
SELECT tenant, actor, request_id, body FROM note_work
WHERE tenant = ? AND actor = ? AND request_id = ? AND state = 'pending';
```

```sql
UPDATE note_work SET state = 'saved'
WHERE tenant = ? AND actor = ? AND request_id = ? AND state = 'pending'
  AND EXISTS (
    SELECT 1 FROM notes n WHERE n.tenant = note_work.tenant
      AND n.actor = note_work.actor AND n.request_id = note_work.request_id
      AND n.body = note_work.body
  );
```

- Acknowledge after commit or a confirmed terminal outcome. Inspect zero changes with a scoped lookup. Retry ambiguous results without marking them failed.
- For a transient error, use a bounded retry policy such as `message.retry({ delaySeconds: Math.min(300, 2 ** message.attempts) })`. Configure retry limits and a monitored dead-letter queue.
- Record definitive failures conditionally on pending state. Reconcile exhausted deliveries and stop repeated dispatch of poison work. Production dispatchers need bounded scanning, scheduling and attempt tracking.

## Keep optimistic changes separate

Create one immutable intent per click with `{ key: crypto.randomUUID(), body }`. Retain it for retries. The helper assumes a same-origin session with appropriate request protection. Supply a configured transport for bearer authentication.

```js
export async function submit(intent, send = fetch) {
  try {
    const response = await send('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': intent.key },
      body: JSON.stringify({ body: intent.body })
    });
    if (!response.ok) {
      return [400, 401, 403, 409, 413, 415, 422].includes(response.status)
        ? 'rejected' : 'unknown';
    }
    const result = await response.json();
    if (result.key !== intent.key) return 'unknown';
    if (response.status === 202 && result.state === 'pending') return 'pending';
    if (response.status === 200 && result.state === 'saved') return 'saved';
    return 'unknown';
  } catch {
    return 'unknown';
  }
}
```

- In TanStack Query, pass the intent as mutation variables. Keep pending entries keyed by account and intent outside the confirmed list. Handle every returned state explicitly, including resolved rejections.
- On acceptance or uncertainty, show a pending or checking state and retry the same intent with a bounded delay. Preserve unresolved work after timeout. A rejected retry alone cannot disprove a prior commit.
- On confirmation, reconcile by request ID and invalidate the scoped query. On definitive rejection, remove only that overlay and keep the draft editable. Clear or isolate overlays when accounts change.
