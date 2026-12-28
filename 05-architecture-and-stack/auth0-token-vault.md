---
name: "auth0-token-vault"
priority: 2
pack: "architecture"
triggers:
  - "token vault"
  - "federated token"
  - "CIBA"
  - "agent on behalf of user"
  - "google calendar agent"
  - "user delegation"
  - "async authorization"
  - "human confirmation"
  - "agent acts as user"
  - "AuthorizationPendingInterrupt"
  - "OwnedAgent"
  - "AuthAgent"
paths:
  - "**/agents/**"
  - "**/wrangler.{toml,jsonc}"
  - "**/agent.ts"
  - "**/server.ts"
---

# Auth0 Token Vault and CIBA for agents

Use [Token Vault](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault) when a verified person connects a supported external account. Use [CIBA](https://auth0.com/docs/get-started/authentication-and-authorization-flow/client-initiated-backchannel-authentication-flow) for a configured backchannel authentication flow. Bind consequential actions to explicit approval of their exact details.

## Choose credentials by actor

| Operation | Credential and decision |
| --- | --- |
| A person signs into the application | Use the existing app session and verify tenant membership. |
| A Worker calls its own service API | Use an authorized workload identity. An Auth0 client credentials token represents the application. |
| An agent checks the person's calendar | Exchange a validated user token for a connected account token with a narrow provider scope. |
| An agent requests a consequential write | Authorize the tool, present the exact operation and require a single-use approval. Recheck permissions before dispatch. |

The template `auth0-token-cache.ts` serves machine clients only. The public client in `oauth2-pkce-cache.ts` starts user authorization and exchanges codes. Copy `auth0-domain.ts` with either, plus `oauth2-client-credentials-cache.ts` for machine clients. Configure the exact issuer, audience and registered callback outside model input.

## Configure the Worker and Durable Object

- Configure the Auth0 API, confidential exchange client and supported upstream connection. Request only the provider scopes the tool needs. Confirm plan and tenant support for CIBA independently.
- Configure a trusted HTTPS callback and a fixed application origin for production. Put client credentials and session keys in [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/). Keep provider secrets out of browser bundles.
- Bind the object owning the pending action. For a new SQLite-backed class, export it from the Worker and add a [migration](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/). Append a fresh tag when extending an existing migration history.
- Token Vault holds the connected account credentials. Keep app sessions separate. Avoid copying refresh tokens into KV, chat history, prompts, tool arguments or browser-visible errors.
- Workers KV is eventually consistent. Use a single authoritative object or transactional database for approval consumption and replay protection.

## Protect the Hono and agent boundary

1. Authenticate HTTP requests and WebSocket upgrades. Verify the session or a token for the intended resource. For browser sockets check the Origin against trusted deployment configuration.
2. Resolve the actor from issuer and subject. Check tenant membership and ownership of the requested conversation. Derive object routing from trusted records.
3. Build a fresh internal request from approved fields. Drop client identity headers, cookies and refresh credentials. Pass only the server-derived actor and operation over a private binding.
4. Reauthorize each tool invocation and any delayed continuation. An open socket does not guarantee the actor still has permission. Keep execution credentials in a server-side component.
5. When using an SDK adapter, confirm the installed package exports, session behavior and ownership checks. Verify the same restrictions on ordinary requests and upgrades.

## Exchange a user access token

Follow the [Auth0 access token exchange](https://auth0.com/docs/secure/call-apis-on-users-behalf/token-vault/access-token-exchange-with-token-vault) for a backend API linked to a Custom API Client.

1. Validate the incoming Auth0 access token for the backend. Verify its issuer, audience, validity, scopes and subject. Confirm the requested account belongs to this user in this tenant.
2. Authenticate the confidential client at the configured Auth0 token endpoint. Send the validated user access token as `subject_token`. Select the connection and grant parameters from server configuration.
3. Send the returned provider access token only to the approved provider endpoint. Use a bound timeout and reject redirects. Return a minimal tool result.
4. For missing consent, pause and direct the authenticated person through the provider connection flow. Bind state to the initiating session. Recheck account ownership after callback.
5. On revocation, insufficient scope or repeated authentication failure, stop. Never substitute a machine identity or silently replay a write.

## Calendar availability example

Request `https://www.googleapis.com/auth/calendar.freebusy` for the primary calendar. This [FreeBusy query](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query) returns only an availability decision. Validate user-supplied dates before constructing the Date objects. Treat errors and incomplete responses as unknown.

```ts
export async function isPrimaryFree(token: string, start: Date, end: Date): Promise<boolean> {
  if (!token.trim() || !(start.getTime() < end.getTime())) throw new Error('Invalid calendar request');
  const response = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timeMin: start.toISOString(),
      timeMax: end.toISOString(),
      items: [{ id: 'primary' }],
    }),
  });
  if (!response.ok) throw new Error('Calendar request failed');
  const data: unknown = await response.json();
  if (data && typeof data === 'object' && 'calendars' in data) {
    const calendars = data.calendars;
    if (calendars && typeof calendars === 'object' && 'primary' in calendars) {
      const result = calendars.primary;
      if (result && typeof result === 'object' && 'busy' in result && Array.isArray(result.busy) &&
          (!('errors' in result) || (Array.isArray(result.errors) && !result.errors.length))) {
        return result.busy.length === 0;
      }
    }
  }
  throw new Error('Calendar availability unknown');
}
```

Keep raw responses and provider errors out of model output. A free interval can change before a booking. Check again before committing a reservation.

## Backchannel approval and recovery

- Configure a supported channel in the tenant. Auth0 supports Guardian push and custom notification paths. Confirm enrollment and test denial before enabling real actions.
- Persist an immutable operation ID, actor, tenant, target, exact parameters, deadline and idempotency key. Display a matching summary in a trusted UI. Do not put secrets in the binding message.
- Store the returned authorization request ID privately. Derive expiry and the next poll from the response. Suspend the operation while waiting. Authentication alone cannot approve an arbitrary change.
- For [CIBA poll mode](https://openid.net/specs/openid-client-initiated-backchannel-authentication-core-1_0.html), respect the returned interval. If absent, use the protocol default of five seconds. On `slow_down`, increase subsequent intervals by at least five seconds.
- A [Durable Object alarm](https://developers.cloudflare.com/durable-objects/api/alarms/) may run more than once. Schedule the earliest due item, process only due operations and reschedule the earliest remaining deadline. Coordinate with other uses of the object's single alarm.
- On denial, expiry, cancellation or unknown terminal errors, stop and record the outcome. Bound transient retries by the deadline. Ignore late results for superseded requests.
- On success verify the returned identity, approval record and current permissions. Atomically claim the matching operation once. Reuse its idempotency key downstream. Reconcile uncertain outcomes before retrying a write.

## Verification

- Mock token and calendar endpoints locally. Test missing consent, cross-tenant selection, invalid issuer, expired credentials and a successful HTTP response with per-calendar errors.
- Exercise duplicate alarms, delayed approval, changed parameters, revoked privileges and a crash after downstream success. Verify no duplicate effects and no credential material in logs.
- Use an isolated tenant and a test account for integration checks. Verify callback registration, session protection and the notification channel. Local Worker execution can call remote APIs, so isolate credentials and bindings explicitly.

## Related guidance

- `[[cf-agents-do-pattern]]` for object lifetime and routing.
- `[[cf-zero-trust-access]]` for edge identity checks.
- `[[mcp-auth-options]]` for transport and downstream delegation.
- `[[ai-agent-supervisor]]` for tool authorization.
