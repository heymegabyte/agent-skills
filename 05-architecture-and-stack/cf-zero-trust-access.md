---
name: "cf-zero-trust-access"
priority: 2
pack: "architecture"
triggers:
  - "zero trust"
  - "CF Access"
  - "cloudflare access"
  - "access policy"
  - "admin dashboard"
  - "internal tool"
  - "beta feature"
  - "JWT verification"
  - "protect route"
  - "auth without boilerplate"
paths:
  - "**/wrangler.{toml,jsonc}"
  - "**/middleware*"
  - "**/admin/**"
  - "**/internal/**"
---

# CF Zero Trust Access

Use [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) to gate a Worker at the edge. Verify the application assertion again inside the Worker. Keep resource permissions in application code.

## Choose the boundary

- Use an identity provider group for employee dashboards, private previews and internal tools.
- Use product authentication for customer accounts, memberships and tenant isolation. Preserve an existing Clerk integration where required.
- Use a separate Service Auth application for a scheduled job. Keep its audience distinct from every interactive application.

## Configure the edge

1. Create a [self-hosted application](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) for the proxied hostname `admin.example.com`.
2. Add an Allow policy for the approved administrator group. Require the appropriate IdP and any mandatory device conditions. Exclude Everyone and Bypass.
3. Copy the team slug from `your-team.cloudflareaccess.com` and the exact application audience tag. Replace sample values in trusted deployment configuration. Reject empty values at startup.
4. For a shared hostname, cover [both the parent and descendants](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/). A wildcard like `/admin/*` misses `/admin`. Check more specific applications for overrides.
5. Inventory custom domains, routes, direct origins and alternate Worker URLs. Protect each or disable unused entry points. In Wrangler TOML, put these settings above any tables when both alternate endpoints are unnecessary.

```toml
workers_dev = false
preview_urls = false
```

## Verify the assertion

- Read `Cf-Access-Jwt-Assertion` at the origin. The browser session cookie is separate. Reject missing or invalid assertions before returning private content.
- Check RS256, the signature, exact team issuer, intended audience, expiry and any not-before time. Use [the team's rotating keys](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) from trusted configuration.
- Select a matching key by `kid` from the JWKS. Keep the resolver at module scope and allow key refresh. Never build a key URL from an incoming claim.
- [Human and service claims differ](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/). Require the identity fields used for authorization. Avoid logging assertions, cookies or raw identity claims.

## Hono admin Worker

Install `hono` and `@hono/cloudflare-access`. This example uses the 0.4.2 middleware on a dedicated admin Worker. Give the factory a team slug and an explicit audience. Its cookie fallback makes the initial header check important.

```ts
import { Hono } from 'hono';
import { cloudflareAccess } from '@hono/cloudflare-access';

const app = new Hono();
app.use('*', async (c, next) => {
  if (!c.req.header('Cf-Access-Jwt-Assertion')?.trim()) return c.body(null, 401);
  await next();
});
app.use('*', cloudflareAccess('your-team', 'admin-aud'));
app.use('*', async (c, next) => {
  const { sub, email } = c.get('accessPayload');
  if (typeof sub !== 'string' || !sub.trim() ||
      typeof email !== 'string' || !email.trim()) return c.body(null, 403);
  await next();
});

app.get('/admin', (c) => c.json({ authenticated: true }));
app.get('/admin/dashboard', (c) => c.json({ authenticated: true }));
export default app;
```

Register all private handlers after the guards. For a shared Worker, mount this app with `parent.route('/', app)` only if the entire parent should be protected. Otherwise use a dedicated sub-app with relative routes and mount it at `/admin`. Test the bare path and descendants. Enforce permissions and CSRF controls before mutations.

## Service Worker with jose

Create a separate application for `jobs.example.com`. Add a [Service Auth policy](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) limited to the intended service token. Install `jose`. Replace the sample issuer, job audience and client ID with the provisioned values.

```ts
import { createRemoteJWKSet, jwtVerify } from 'jose';

const issuer = 'https://your-team.cloudflareaccess.com';
const keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));

export default {
  async fetch(request: Request): Promise<Response> {
    if (new URL(request.url).pathname !== '/internal/check') return new Response(null, { status: 404 });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!token) return new Response(null, { status: 401 });
    try {
      const { payload } = await jwtVerify(token, keys, {
        algorithms: ['RS256'],
        issuer,
        audience: 'jobs-aud',
        requiredClaims: ['exp', 'common_name'],
      });
      if (payload.common_name !== 'job-client.access') return new Response(null, { status: 403 });
    } catch {
      return new Response(null, { status: 401 });
    }
    return new Response(null, { status: 204 });
  },
};
```

The service-token application must allow only the expected token. Other credential types can also carry a common name. Keep the job action outside the verification catch block so failures remain observable.

## Calling Worker

Store credentials as [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) on the caller. Send both headers on each Service Auth request. Reject redirects and unexpected responses so an HTML login page cannot count as a successful job.

```ts
interface Credentials {
  SERVICE_TOKEN_ID: string;
  SERVICE_TOKEN_SECRET: string;
}

export async function checkJob(env: Credentials): Promise<void> {
  if (!env.SERVICE_TOKEN_ID?.trim() || !env.SERVICE_TOKEN_SECRET?.trim()) {
    throw new Error('Missing job credentials');
  }
  const response = await fetch('https://jobs.example.com/internal/check', {
    method: 'POST',
    redirect: 'error',
    headers: {
      'CF-Access-Client-Id': env.SERVICE_TOKEN_ID,
      'CF-Access-Client-Secret': env.SERVICE_TOKEN_SECRET,
    },
  });
  if (response.status !== 204) throw new Error('Job identity check failed');
}
```

Rotate the caller secret in coordination with the service token. If the client ID changes, update the policy and receiver allowlist as well. Verify the previous credential stops working after revocation.

## Identity, testing and audit

- Configure an [identity provider](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/) that supplies the group attributes your policy needs. Recheck membership mapping and session duration after changes.
- In local tests use disposable signed fixtures and a stub key endpoint. Keep the verification path enabled. Exercise wrong issuer, audience, expiry, missing identity, denied users and unavailable keys.
- On an authorized deployment test permitted and denied identities on each hostname, parent path and nested route. Verify the public status route independently if present.
- [Authentication logs](https://developers.cloudflare.com/cloudflare-one/insights/logs/dashboard-logs/access-authentication-logs/) record login decisions. Check availability and retention of per-request logs separately. Record privileged actions with a minimal actor reference and outcome. Assess compliance requirements independently.

## Related controls

- `[[feature-flags]]` for rollout and admin permissions.
- `[[cf-do-rate-limiter]]` for abuse controls on authenticated traffic.
- `[[cloudflare-lock-in-is-leverage]]` for platform tradeoffs.
