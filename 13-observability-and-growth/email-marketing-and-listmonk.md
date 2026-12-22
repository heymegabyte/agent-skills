---
name: "Email Marketing and Listmonk"
description: "Deploy Listmonk on Coolify, accept public newsletter requests in Hono, verify double opt-in, manage preferences and prepare bulk campaigns through SES."
updated: "2026-12-21"
---

# Email Marketing and Listmonk

Use Listmonk through SES for subscribed mail. Send transactional mail through SES separately. Follow [email deliverability](../rules/email-deliverability.md) and verify sender authentication and suppression handling before release.

## Coolify deployment

- Select a tested [Listmonk release](https://listmonk.app/docs/installation/) and pin the image digest. Verify ownership of the configured origin, proxy and SES region.
- Bind `LISTMONK_app__address` to the internal container interface on port 9000. Expose only required public endpoints over HTTPS. Restrict admin and management API access independently.
- Configure external Neon PostgreSQL through [database settings](https://listmonk.app/docs/configuration/). Use verified TLS, scoped credentials from the secret store and a separate database. Test backups and restore before upgrades.
- Run installation only on a new database. Use the release's upgrade procedure once per migration. Verify public root URLs, SMTP and preference links with a dedicated test list.
- Confirm the Worker verification gate covers every public signup path. Restrict direct origin access to the Worker for proxied signup. Keep confirmation and preferences accessible to recipients.

## Hono Worker proxy

Rate-limit `POST /api/newsletter/subscribe` and bound the body before JSON decoding. Select the newsletter from trusted tenant configuration. Never return the administrative list catalog. Use the public subscription API only for a public list configured for double opt-in.

```typescript
import { z } from 'zod/v4';

const signup = z.strictObject({
  email: z.string().trim().max(254).pipe(z.email()),
  name: z.string().trim().min(1).max(100).optional(),
  turnstileToken: z.string().min(1).max(2048),
});
const verification = z.object({
  success: z.literal(true),
  hostname: z.string().min(1),
  action: z.literal('newsletter'),
});

export function publicSubscription(input: unknown, result: unknown,
  site: { hostname: string; listUuid: string }) {
  const request = signup.parse(input);
  const proof = verification.parse(result);
  if (proof.hostname !== site.hostname) throw new Error('Unexpected signup origin');
  return {
    email: request.email,
    ...(request.name ? { name: request.name } : {}),
    list_uuids: [z.uuid().parse(site.listUuid)],
  };
}
```

1. Parse the request with `signup.safeParse`. Reject unexpected keys. Configure the Turnstile widget with action `newsletter`.
2. Call [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) server-side with the secret and submitted token. Require a successful HTTP response. Pass its parsed JSON as `result`. Never accept verification data or site configuration from the client.
3. Send only the returned object to [POST /api/public/subscription](https://listmonk.app/docs/apis/subscribers/) on the fixed HTTPS origin without admin credentials. Enforce deadlines and reject redirects on both requests. Check any additional native CAPTCHA requirements before integration.
4. Validate provider response status and body against the installed version. Give new, duplicate and suppressed addresses the same neutral response. Avoid logging email, tokens, links or provider bodies.
5. Distinguish malformed input and service outages. Do not claim delivery on a timeout. Reconcile uncertain writes before retrying and prevent repeated confirmation mail.

## Double opt-in and unsubscribe

- Requesting confirmation grants no marketing permission. Verify confirmation on the intended list before sending. Test new, pending, confirmed, suppressed and expired cases. Set a documented retention policy for unconfirmed records.
- Use Listmonk's signed unsubscribe and preference links. Verify actual list scope and cross-list behavior. Never let an unauthenticated email lookup change subscriptions or global suppression.
- Check the visible unsubscribe link and [one-click headers](https://www.rfc-editor.org/rfc/rfc8058) separately. Use a signed HTTPS endpoint for one-click POST and require no login. A scanner visiting a GET link must not opt a recipient out.
- Preserve opt-outs across retries, imports and restores. Reserve global suppression for the applicable request, complaint or bounce policy.

## Campaign creation via API

Use a scoped API identity in the authorized back office. Keep draft preparation and dispatch separate. Resolve the audience, template and sender from approved records. The following [campaign request](https://listmonk.app/docs/apis/campaigns/) illustrates draft fields with synthetic IDs.

```json
{
  "name": "Member update rehearsal",
  "subject": "Your member update",
  "lists": [42],
  "template_id": 7,
  "type": "regular",
  "content_type": "richtext",
  "body": "<p>The new member guide is ready.</p>"
}
```

- Submit `POST /api/campaigns` once. Validate the returned ID and read back `GET /api/campaigns/{id}` to check draft status, recipients, content and schedule. Reconcile retries by an internal operation ID.
- Use only approved test inboxes for `POST /api/campaigns/{id}/test`. Inspect rendered MIME, tracking, subject, links and plain text.
- After explicit send authorization, verify the final audience and suppressions. For scheduled delivery configure `send_at` with an explicit offset and request `scheduled` using `PUT /api/campaigns/{id}/status`. Never force a scheduled send into `running`.
- Confirm provider status and observed delivery separately. Pausing cannot recall mail already handed to the transport.

## Go template system

Use a trusted [campaign template](https://listmonk.app/docs/templating/) with one content insertion point. Do not compile recipient input as template source. Verify personalization with missing names, special characters and images disabled.

```html
<h1>{{ .Campaign.Subject }}</h1>
{{ template "content" . }}
<p><a href="{{ UnsubscribeURL }}">Unsubscribe or manage preferences</a></p>
```

Supply approved sender identity and physical address in the production footer. Verify the final destination of every link. Enable tracking only when permitted.

## Webhook integration and reconciliation

Use the installed [bounce processor](https://listmonk.app/docs/bounces/) and verified SES notification path. For SNS, authenticate the signature and expected topic before acting. Deduplicate deliveries and test invalid signatures. Reconcile confirmed subscriptions and campaign state via the supported API unless the deployed integration documents verified callbacks. Send only sanitized aggregates to analytics.

## Footer newsletter component

Compose a React form from `@theme.tools/ui`. Include an email label, autocomplete, explicit list purpose, privacy link and Turnstile challenge. Support keyboard input, pending, retry and an accessible response. Prevent double submits. Reset the challenge before retrying. Check that pending signup does not enroll the visitor in any other list.
