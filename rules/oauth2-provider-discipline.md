---
last_reviewed: 2026-10-04
superseded_by: null
priority: 2
pack: core
triggers:
  - "OAuth2"
  - "oauth"
  - "which auth provider"
  - "Bitwarden token"
  - "Auth0"
  - "Okta"
  - "Cognito"
  - "M2M"
  - "PKCE"
paths:
  - "template/utils/**token-cache*"
  - "src/worker/**"
  - "workers/**"
---

# OAuth2 Provider Discipline

Use Better Auth by default for new applications. Retain established Clerk M2M integrations where required. Verify installed provider support before choosing a helper.

## Provider quick-reference

- Human sign-in uses a supported identity flow. Use OpenID Connect when available. For OAuth-only providers use their documented authenticated identity endpoint.
- Workload access requires a grant the resource server accepts. Client credentials represent a confidential client and cannot substitute for user consent.

## User flows

- Use authorization code with PKCE S256 and an exact registered redirect. Bind the callback to a one-time transaction and enforce CSRF protection.
- Keep the verifier and expected issuer within that transaction. Validate state and any issued nonce. Reject mismatches, reused codes and unapproved return paths.
- Keep client secrets outside browser apps. Use the approved confidential server integration where required.

- Validate ID tokens through the issuer library before account mapping. Bind the issuer and stable subject together. Never link solely by matching email.
- Test denied consent, wrong audience, wrong tenant and interrupted callbacks with synthetic fixtures.

## Resource servers

- Enforce audience, expiry, scope, tenant and resource ownership according to the issuer contract. Use approved introspection for opaque tokens where required.
- Do not assume every access token is a JWT. Never accept an ID token as API authorization.

- For signed JWTs use a maintained verifier with expected issuer, audience, allowed algorithms, trusted keys and relevant lifetime checks. Reject validation failures.

## Provider profiles

- Read [provider selection and fixtures](../reference/oauth2-provider-discipline.md) before selecting a local helper.
- Scope caches by issuer, client, audience, tenant, permissions and credential version. Respect actual expiry with bounded skew and invalidate revoked entries.
- Use the broker for scoped credentials. Keep all tokens out of logs and fixtures. Follow [[secret-provisioning]] and [[mcp-server-hardening]].
