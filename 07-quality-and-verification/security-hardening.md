---
name: "Security Hardening"
version: "2.1.0"
updated: "2026-12-21"
description: "Review Worker security headers, CSP, Trusted Types, OWASP controls, authentication, Turnstile, rate limits, secret rotation and sensitive data handling."
always-load: false
---

# Security Hardening

## Security headers

- Inspect the actual HTTPS response on success, error and redirect paths. Use `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin` and a route-specific Permissions Policy.
- Disable legacy filtering with `X-XSS-Protection: 0` if needed. Remove framework banners where controlled.
- Start HSTS with a short lifetime. Verify every affected host before extending it to subdomains.
  Preloading is a separate domain-wide operational decision.
- Test popup sign-in, embedded payments and third-party assets before enforcing opener, embedder or resource isolation.
  Allow only needed capabilities on camera, audio and payment routes.

## CSP template

For a server-rendered first-party document, generate a fresh policy and nonce together.

```typescript
function documentPolicy() {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const policy = [
    "default-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "require-trusted-types-for 'script'",
    "trusted-types 'none'",
  ].join('; ');
  return { nonce, policy };
}
```

- Send `policy` as `Content-Security-Policy` and pass the matching `nonce` only to intended script elements.
  Keep nonced HTML out of shared caches. For immutable HTML use hashes of the exact approved script bytes.
- Inventory scripts loaded by trusted roots. Test a blocked script and a trusted one before enforcing changes.
  Exercise integration-specific frame and connection sources with a report-only policy.
- `trusted-types 'none'` prevents policy creation in supporting browsers. When a library needs a policy,
  review its sanitization and allow only its name. Use safe sinks such as `textContent` on every browser.

## OWASP Top 10:2025 prevention

Use the [web risks](https://owasp.org/Top10/2025/) to select negative tests.

- **A01** Check action and resource ownership against verified tenant membership on every request.
- **A02** Verify production defaults, headers and disabled debug routes.
- **A03** Verify lockfiles, build dependencies and release provenance before installation.
- **A04** Use HTTPS and managed secrets. Exclude tokens and personal data from URLs and logs.
- **A05** Validate body, query, parameters and relevant headers with Zod. Bind query values and allowlist identifiers.
- **A06** Model abuse cases before implementation. Include duplicate submissions and service outages.
- **A07** Verify sessions server-side and throttle authentication. Test expired and revoked credentials.
- **A08** Verify webhook signatures against original request bytes before parsing. Deduplicate deliveries.
- **A09** Alert on denied access and invalid signatures. Record outcome and correlation ID without raw payloads.
- **A10** Fail closed on authorization errors and return safe errors. Verify transaction rollback.

## Authentication and request boundaries

- Use Better Auth for new projects. Retain existing Clerk M2M contracts. Validate token type, issuer,
  audience, expiration and scopes using the provider SDK. Reject missing or malformed credentials.
- Set `Secure` and `HttpOnly` on session cookies. Choose `SameSite` with the actual sign-in flow.
  Protect cookie-authenticated mutations with framework CSRF controls and validate request origins.
- Restrict credentialed CORS to approved origins. Send `Vary: Origin` when reflecting an allowed origin.
  Enforce authorization independently of the browser and reject state changes through GET.

## Rate limiting

- Use a Workers rate limiting binding for approximate abuse protection. Scope keys by route and verified
  principal where available. Handle denial with HTTP 429 and test behavior when the binding fails.
- Counters apply separately per Cloudflare location. For strict quotas, coordinate by quota owner with a
  Durable Object and persist decisions atomically. Test concurrent calls and retries at the limit.
- Avoid Workers KV read-modify-write counters. Concurrent writes can lose increments.

## Turnstile verification

On protected public forms, call Siteverify before side effects. Read expected values from trusted route configuration.
Tokens are single-use and expire after five minutes. Request a fresh challenge after rejection.

```typescript
async function verifyTurnstile(token: unknown, secret: string, host: string, action: string): Promise<boolean> {
  if (typeof token !== 'string' || !token.trim() || token.length > 2048 || !secret || !host || !action) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const result: unknown = await res.json();
    return typeof result === 'object' && result !== null &&
      'success' in result && result.success === true &&
      'hostname' in result && result.hostname === host &&
      'action' in result && result.action === action;
  } catch {
    return false;
  }
}
```

- Configure the widget action to match the route. Test wrong host, wrong action, timeout, malformed JSON,
  expired token and replay. Confirm no protected write occurred. Record only a sanitized failure category.

## Rotation and dependencies

- Use Worker secrets or the approved secret manager. Keep local secrets out of version control.
- Assign rotation owners and deadlines. After exposure, revoke affected credentials promptly, provision replacements,
  verify dependent services and confirm old credentials no longer work.
- Run dependency checks before release. For npm, use `npm audit --audit-level=high` including build dependencies.
  Treat registry or transport errors as incomplete checks. Review advisory reachability and remediation.

## Agent controls

- Keep retrieved text and tool responses outside the trusted instruction boundary. Validate structured tool inputs.
- Enforce user scope, destination and action authorization outside the model. Isolate execution and bound retries.
- Test denied operations and redaction. Audit decision outcomes without storing prompts or credential-bearing output.

## Applicability checks

- [PCI SSC](https://www.pcisecuritystandards.org/faqs/1588/) distinguishes embedded payment forms from redirects.
  Confirm scope and applicable script protections with the acquirer.
- Check [California privacy guidance](https://oag.ca.gov/privacy/ccpa) for applicable sale or sharing opt-outs
  and Global Privacy Control handling.
- Review [Article 50](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50) by role and use case,
  including disclosure exceptions and marking obligations.
- Assess [CRA reporting](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting) for affected manufacturers,
  actively exploited vulnerabilities and severe incidents. Confirm current obligations with qualified counsel.
- For local network access, test Chrome permission grants and denials in a secure context.
  The earlier Private Network Access response header cannot grant user permission.

## Ownership

Use this guide for defensive reviews. Route stack decisions to the architecture skill and release verification
to the deployment skill. Keep evidence of enforcement with each change.
