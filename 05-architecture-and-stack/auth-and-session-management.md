---
name: "Auth and Session Management"
description: "Better Auth on Hono and Workers, retained Clerk integrations, organization permissions, session handling, webhook sync to D1 and machine identities."
updated: "2026-12-21"
---

# Auth and Session Management

Use Better Auth for new products. Preserve Clerk where existing clients or machine identities depend on it. Keep the two identity domains separate through a deliberate migration.

## Hono and Workers

Use [the starter factory](cf-saas-template-stack.md) and the [Better Auth Hono integration](https://www.better-auth.com/docs/integrations/hono). Apply origin checks, request limits and CSRF protections before state changes. Protect domain routes separately from the auth handler.

```ts
app.on(['GET', 'POST'], '/api/auth/*', c => createAuth(c.env).handler(c.req.raw))

app.get('/api/me', async c => {
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'Unauthorized' }, 401)
  return c.json({ id: session.user.id }, 200, { 'Cache-Control': 'no-store' })
})
```

## Route protection and roles

- Allow only explicit public routes such as marketing pages and a minimal health probe. Require provider verification on each webhook endpoint.
- Require an active session and current organization membership. Check the specific permission for administration, billing or impersonation. Bind reads and writes to the verified tenant and resource owner.
- Treat roles as scoped grants. Validate invitation acceptance, role removal, deletion and MFA freshness. Deny unknown permission combinations. Use a consistent disclosure policy for forbidden and missing resources.
- In React, gate navigation for usability and clear tenant caches on logout or organization change. Enforce authorization again at the Worker, including direct requests.

## Retained Clerk sessions

- Use the backend client's [authenticateRequest](https://clerk.com/docs/reference/backend/authenticate-request) with approved origins in `authorizedParties` and explicit accepted token type. Handle signed-out and handshake states before using the verified principal.
- Keep signing secrets and private backend keys in [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Keep public keys distinct. Validate issuer, audience where applicable, lifetime and session status.
- Recheck sessions and permissions for sensitive operations, reconnects and long-lived sockets. Revoke access for idle subscribers too. Protect cookie sessions with Secure, HttpOnly and appropriate SameSite settings.

## Clerk webhook sync to D1

Use [verifyWebhook](https://clerk.com/docs/reference/backend/verify-webhook) from `@clerk/backend/webhooks`. Pass the untouched request to the verifier. In this route fragment `applyVerifiedEvent` is the application's durable event processor.

```ts
app.post('/api/webhooks/clerk', async c => {
  const signingSecret = c.env.CLERK_WEBHOOK_SIGNING_SECRET
  if (!signingSecret) return c.json({ error: 'Unavailable' }, 503)
  let event
  try {
    event = await verifyWebhook(c.req.raw, { signingSecret })
  } catch {
    return c.json({ error: 'Invalid delivery' }, 400)
  }
  const deliveryId = c.req.header('svix-id')
  if (!deliveryId) return c.json({ error: 'Missing delivery ID' }, 400)
  await applyVerifiedEvent(c.env.DB, deliveryId, event)
  return c.json({ received: true })
})
```

- Validate the event type and payload. Persist the delivery ID and effect atomically or enqueue durably before acknowledgment. A failed write must remain retryable.
- Key local identities by provider and immutable user ID. Store membership per organization. Match the primary email by identifier, allow absent addresses and never link accounts by email alone.
- Handle retries, delayed updates and deletes with version checks, tombstones and reconciliation against provider state. A local projection can lag and cannot establish authorization alone.

## Machine access and provisioning

- Keep customer API keys, service tokens and interactive sessions on separate verification paths. Restrict audience, permissions, lifetime and scope. Test revoked credentials and key rotation.
- Check installed SDK and CLI versions, account capabilities and directory settings before changing auth configuration. Verify deprovisioning explicitly. Membership webhooks alone do not implement SCIM.
- Test expired tokens, wrong organizations, stale roles, logout, forged webhooks, duplicate deliveries and storage failures with synthetic fixtures.
