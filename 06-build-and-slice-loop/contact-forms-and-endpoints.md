---
name: "Contact Forms and Endpoints"
version: "3.0.0"
updated: "2026-12-14"
description: "Build a contact form with accessible retry states, Turnstile, Hono, Zod 4, a durable D1 inbox and separate Amazon SES notifications."
---

# Contact Forms and Endpoints

## Default contact form

- Provide a contact route and a monitored fallback address on every site. State who receives the message, retention and expected response time.
- Compose a React form from `@theme.tools/ui`. Label name, email and message visibly. Use required controls, name and email autocomplete, email type and limits of 200, 254 and 5000 characters respectively.
- Show remaining message length. Associate field errors with `aria-describedby`, mark invalid fields and focus the first invalid control. Announce progress and receipt in a persistent status region.
- Render Turnstile with the public sitekey and action `contact`. Keep submission disabled until the widget supplies a token. On expiry or error clear it, offer a reset and keep the fallback address visible even without JavaScript.

## Save the inbox entry

Apply the migration once. Use the second statement as the Worker’s `saveContact` SQL string. Keep the inbox private, restrict staff access and schedule deletion under the published policy.

```sql
CREATE TABLE contact (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  notice TEXT NOT NULL DEFAULT 'pending' CHECK (notice IN ('pending','sending','sent','review')),
  created INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;
```

```sql
INSERT INTO contact (id, name, email, message) VALUES (?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET id = excluded.id
WHERE contact.name = excluded.name AND contact.email = excluded.email
  AND contact.message = excluded.message
RETURNING id;
```

An identical retry returns its original ID. A different payload under that ID returns no row. Exclude the single-use challenge from storage and comparison. Deduplication lasts while the row exists.

## Verify and accept

Save as `verify.js` on the server. Compare against the configured hostname. Turnstile tokens last five minutes and replay detection can lag, so retain the database constraint.

```javascript
export async function verify(token, secret, host, post = fetch) {
  const response = await post('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Verification unavailable');
  const result = await response.json();
  return result?.success === true && result.hostname === host && result.action === 'contact';
}
```

Mount on the existing Hono app with D1 binding `DB`, rate limiter `CONTACT_LIMIT`, secret `TURNSTILE_SECRET` and `CONTACT_HOST`. Configure the limiter for a 60-second window. Counts are approximate per location. Use a trusted edge client identifier and account for shared IPs.

```typescript
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { verify } from './verify.js';

const contact = z.strictObject({
  id: z.uuidv4(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().max(254).pipe(z.email()),
  message: z.string().trim().min(1).max(5000),
  token: z.string().trim().min(1).max(2048),
});

app.post('/api/contact', bodyLimit({ maxSize: 65536 }), async (c) => {
  if (c.req.header('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return c.body(null, 415);
  const parsed = contact.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ fields: Object.keys(z.flattenError(parsed.error).fieldErrors) }, 400);
  const { id, name, email, message, token } = parsed.data;
  const ip = c.req.header('CF-Connecting-IP');
  if (!ip) return c.body(null, 503);
  try {
    if (!(await c.env.CONTACT_LIMIT.limit({ key: ip })).success) return c.body(null, 429);
    if (!(await verify(token, c.env.TURNSTILE_SECRET, c.env.CONTACT_HOST))) return c.body(null, 403);
    const row = await c.env.DB.prepare(saveContact).bind(id, name, email, message).first();
    if (!row) return c.body(null, 409);
    return c.json({ id });
  } catch {
    return c.body(null, 503);
  }
});
```

- Have a scheduled consumer atomically claim pending rows by changing `pending` to `sending` with a conditional update and `RETURNING`. Monitor stale claims and move ambiguous sends to manual review.
- Use Amazon SES with a verified sender, fixed staff recipient, fixed subject and a plain-text reference to the inbox ID. Mark provider acceptance as `sent`. Track delivery and bounce events separately.
- Keep user text out of headers, logs and analytics. Render it as text in the inbox. Skip automatic replies to unverified addresses. Count new rows for submission volume.

## Retry without losing edits

Create one `submission()` per mounted form using a stable ref. Pass a snapshot of the three fields and the current widget token from the submit handler after preventing default navigation.

```javascript
export function submission() {
  let previous, id, busy = false;
  return async ({ name, email, message }, token, post = fetch) => {
    if (busy) return 'busy';
    const snapshot = JSON.stringify([name, email, message]);
    if (snapshot !== previous) {
      id = crypto.randomUUID();
      previous = snapshot;
    }
    busy = true;
    try {
      const response = await post('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name, email, message, token }),
        signal: AbortSignal.timeout(12000),
        redirect: 'error',
      });
      if (response.status === 400) return { fields: (await response.json()).fields };
      if (response.status === 409) return 'conflict';
      if (response.status !== 200 || (await response.json())?.id !== id) return 'retry';
      previous = undefined;
      return 'received';
    } catch {
      return 'retry';
    } finally {
      busy = false;
    }
  };
}
```

- Lock editing and show “Sending…” during the request. Ignore `busy`. In the owning handler’s cleanup, unlock edits, clear the token and call `turnstile.reset(widgetId)`.
- On `received`, clear the fields and counter and announce “Message received.” On field errors use local guidance. For `conflict` offer staff help. On retry preserve input and explain that receipt is uncertain.
- An edit or page reload starts a new attempt. Warn before changing an uncertain submission. A retry of unchanged fields in the mounted form reuses its ID with a fresh token.

## Eight browser checks

Use Playwright against a local fixture with Turnstile test keys and stubbed mail. Intercept the contact POST, count requests and delay responses deterministically. Use locator assertions after each interaction.

1. Submit blank fields. Expect focus on name and zero requests.
2. Enter malformed email. Expect invalid email and zero requests.
3. Save markup-like text. Expect literal text in the staff inbox and no inserted elements.
4. Paste 5001 characters. Expect at most 5000 and a matching counter. Direct oversized field submissions must return 400.
5. Return a matching receipt. Expect cleared inputs, zero count and a visible success message.
6. Return field errors, then simulate an outage. Expect linked errors, retained input and a refreshed challenge.
7. Hold a response. Expect disabled submit and announced progress until settlement.
8. Submit twice while pending. Expect one request. Drop the response, retry and expect one stored row.

## Other forms

- Newsletter signup requires separate consent. Use a public Listmonk double opt-in list and describe confirmation as pending until verified.
- For [donations](../13-observability-and-growth/stripe-billing.md), create Stripe Checkout sessions server-side. Verify webhook signatures, check payment status and record each paid session once, including delayed payments.
- For [feedback](../13-observability-and-growth/user-feedback-collection.md), validate the rating range and text limit, scope D1 records to the authenticated workspace and confirm storage before clearing.
