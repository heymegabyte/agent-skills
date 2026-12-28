---
last_reviewed: 2026-06-29
superseded_by: null
name: "auth-permissions-security-supervisor"
priority: 3
pack: "backend"
triggers:
  - "auth"
  - "permission"
  - "rbac"
  - "tenant"
paths:
  - "concern:auth"
---

# Auth + Permissions + Security Supervisor

Enforce authorization on the server for reads, writes, exports, background jobs and sensitive tool calls.

## Permissions

- Deny by default. Resolve the authenticated actor and current organization membership. Scope database queries and mutations to the authorized tenant and resource.
- Apply the shared policy, including CASL when installed. Client visibility is a usability feature. Recheck permission on every request.
- Use the project's non-disclosure response for cross-tenant identifiers. Exercise synthetic owners, members, revoked roles and unrelated tenants.

## Identity

- Follow [[sso-auth-standard]] and [[oauth2-provider-discipline]]. Require reauthentication for high-impact changes and invalidate sessions on revocation.
- Use Secure and HttpOnly cookies with the appropriate SameSite policy. Verify CSRF controls and sign-in redirects. Partition only where the embedded session requires it.

- For passkeys, validate the challenge, origin, relying party, credential binding, signature, presence and required user verification using the installed library.

## Inputs and effects

- Validate configuration and inputs with Zod. Apply scoped rate limits. Validate Turnstile on the server where used. A passed challenge grants no resource access.
- Verify provider webhooks according to [[notifications-email-webhooks-supervisor]] before processing business fields.

- Record a scoped actor identifier, action, target, time, result and correlation ID. Exclude secret material, full payloads and unnecessary personal information.
- Keep offline secret detection separate from live verification. Require explicit authorization for any external disclosure.

- Treat AI, CMS and OCR output as untrusted. Follow [[csp-trusted-types]], [[sandbox-execution]] and [[ai-agent-security]] before rendering or execution.
