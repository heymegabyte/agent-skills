# Verify failure boundaries

Run `node --test tests/async-save-guidance.test.mjs` from the checkout. The examples use Web APIs and accept dependencies explicitly.

## Build and seed failures

- Validate required configuration before generating files. Use a schema that checks the actual bindings and throws a sanitized configuration error on failure.
- In Vitest, exercise a valid fixture and assert `expect(() => schema.parse(invalid)).toThrow()`. For asynchronous parsing use `await expect(schema.parseAsync(invalid)).rejects.toThrow()`.
- Before seeding, verify destination and existing data. Stop on unexpected state, roll back grouped writes and release resources in a finally block. A Node CLI can set `process.exitCode = 1` after reporting a sanitized error.

## Authenticate before protected work

Pass the Hono request as `c.req.raw`, Zod as `z` and a trusted authentication adapter. In this bearer example the adapter returns null for invalid credentials, an explicit denial for insufficient access or a verified identity. It throws on dependency failure.

Enforce a request byte limit before parsing. Map oversized input to 413. Apply CSRF protections for cookie-based clients. The application error boundary must handle unexpected exceptions without disclosing internal details.

```js
export async function handle(request, authenticate, z, work) {
  const reject = (status, code) => Response.json({ error: code }, {
    status,
    headers: status === 401
      ? { 'WWW-Authenticate': 'Bearer', 'Cache-Control': 'no-store' }
      : { 'Cache-Control': 'no-store' }
  });
  let identity;
  try {
    identity = await authenticate(request);
  } catch {
    return reject(503, 'identity_unavailable');
  }
  if (identity === null) return reject(401, 'authentication_required');
  if (identity?.allowed === false) return reject(403, 'access_denied');
  const verified = z.object({
    allowed: z.literal(true), tenant: z.string().trim().min(1), actor: z.string().trim().min(1)
  }).safeParse(identity);
  if (!verified.success) return reject(503, 'identity_unavailable');
  const media = request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
  if (media !== 'application/json') return reject(415, 'json_required');
  const key = z.string().uuid().safeParse(request.headers.get('Idempotency-Key'));
  if (!key.success) return reject(400, 'invalid_key');
  let input;
  try {
    input = await request.json();
  } catch {
    return reject(400, 'invalid_json');
  }
  const note = z.object({ body: z.string().trim().min(1).max(4000) }).strict().safeParse(input);
  if (!note.success) return reject(400, 'invalid_note');
  return work([verified.data.tenant, verified.data.actor, key.data], note.data.body);
}
```

Wire `work` to `(scope, body) => accept(scope, body, reserve)` from the [durable note example](sync-ui-async-backing.md). Await the returned response. Record sanitized failure categories at the adapter boundary.

## Optional public data

Only use a stale fallback when the product explicitly permits it. This example assumes a public display preference and a local 60-second maximum age in milliseconds. Bound each external call with a timeout. Keep cache refresh failures separate from successful reads.

```js
export async function optionalFlag(key, now, fresh, cached) {
  try {
    const value = await fresh(key);
    if (typeof value === 'boolean') return { value, degraded: false };
  } catch {
    // The caller records the degraded result.
  }
  let entry;
  try {
    entry = await cached(key);
  } catch {
    return { value: false, degraded: true };
  }
  const usable = entry?.key === key && typeof entry.value === 'boolean'
    && Number.isFinite(entry.at) && entry.at <= now && now - entry.at <= 60_000;
  return { value: usable ? entry.value : false, degraded: true };
}
```

Surface degraded state in the UI and telemetry. Never use stale data for access control, entitlement, payment status or a safety switch.

## Notification delivery

Persist a uniquely identified notification intent before acknowledging queued work. If the provider response is lost, reconcile the original operation before sending again. Test rejected enqueue, lost acknowledgements, duplicate deliveries and dead-letter recovery independently.
