---
last_reviewed: 2026-11-28
superseded_by: null
priority: 2
pack: core
triggers:
  - "sign in"
  - "sign-in"
  - "login methods"
  - "SSO"
  - "single sign-on"
  - "Authentik"
  - "magic link"
  - "Google sign-in"
  - "GitHub sign-in"
  - "social login"
  - "auth provider for users"
  - "account closure"
  - "delete account"
paths:
  - "src/worker/**"
  - "workers/**"
  - "**/login/**"
  - "**/auth/**"
---

# SSO + Human Sign-In Standard

Public apps offer Google, GitHub and an email magic link. Internal services use Authentik federated to Google. Follow [[oauth2-provider-discipline]] for protocol choices.

## Public apps

- Use `/login` with the shared CanonicalLogin or AuthLoginTemplate export verified against the installed package. Follow [[public-front-door]] and [[frontend-stack]].
- Keep automated sign-in fixtures in isolated test environments. Verify production has no test-only password endpoint. A hidden control provides no access protection.

- Redirect legacy login routes to `/login`. Preserve only allowlisted parameters. Restrict return paths to validated local destinations.
- Exclude provider messages, authorization codes and tokens from redirects to ordinary app pages. Map errors to fixed public codes.

## OAuth callback verification

- [MUST] If an identity is derived from an ID token, validate its signature, issuer, audience and lifetime before mapping user fields or linking accounts. Verify the nonce when the flow issues one. Keep registered provider callbacks on the exact central HTTPS origin.
- [MUST] Exercise the installed callback runtime through a successful provider fixture, then verify that a correctly signed token for an unrelated audience creates no session. Run the checks in a real consuming runtime against the package candidate before release and verify live credentials separately.

## Authentication diagnostics and account closure

- [MUST] Drop raw authentication library messages and arguments at the log boundary. Use fixed failure codes or bounded messages and safe correlation metadata. Reuse the canonical Theme Tools auth diagnostic policy through a verified package. Drive an installed callback or adapter failure with synthetic identity and token canaries, then verify they are absent from the actual diagnostic output.

- [MUST] Account closure requires current verified authentication, explicit confirmation and an atomic check that shared workspaces retain a verified owner. Withdraw sessions, invitations and grants. Test callbacks and magic-link confirmations already in flight when closure commits, and verify they cannot recreate access. If a temporary identity hold is required, bound it to the observed proof lifetime and permitted execution delay, store only what is required, and prune it.
- [MUST] Carry closure through authenticated recovery records using opaque identity IDs. Rehearse a backup from before the deletion and verify replay erases the identity without reviving sessions, credentials or grants. Keep the restored copy isolated when ownership cannot be reconciled. Verify local fixtures, live provider behavior, signed recovery custody and consumer package adoption separately.

## Magic-link delivery

- [MUST] Use the application's auth service to issue and redeem short-lived, single-use links. For flows that support it, place the token in the fragment of a script-minimal confirmation page and perform redemption only after the user confirms. Keep sign-in and handoff pages out of third-party analytics and response caches.

- [MUST] Route the message through the approved transactional sender. A scoped service binding validates the configured origin, landing path, single recipient, and token structure before submission. The caller owns sign-in admission and rate limits. The receiver owns sender identity and transport configuration.
- [MUST] Exclude token-bearing mail bodies and raw MIME from general delivery ledgers, previews, replay, and telemetry. Use one approved transport. An ambiguous result requires provider evidence before any retry.
- [MUST] Verify sender credentials and authorization in the configured provider account and region. Record local fixture acceptance, provider acceptance, inbox receipt, and single-use redemption separately. Keep recipient addresses and tokens out of evidence reports.

- [MUST] Verify `Cache-Control: no-store` and `Referrer-Policy: no-referrer` on the delivered login, callback, and handoff responses, including disabled and error states. Check the page contract as well as its status code so a generic app shell cannot pass readiness. If a CDN transform overwrites auth headers, scope the correction to the central authority and its auth routes, then verify both the protected routes and an ordinary public page after rollout.

## Internal services

- Configure the approved Authentik Google source for direct sign-in where supported. Use the installed identification flow and preserve validated return state.
- Verify the complete round trip and service role. A Google redirect alone cannot establish session issuance or permission.
- For unsupported integrations use an approved federation alternative and retain audited emergency recovery.

- Apply the approved Cloudflare Access policy to the host. A tunnel alone does not enforce identity or application authorization.

## Headless setup

- Verify actor, provider project, target service and minimum administrative permissions before configuration. Check current state and recovery first.
- A successful identity lookup cannot prove write access. Reconcile a denial through the approved administrator. Never mint a replacement to override a refusal.
- Follow [[secret-provisioning]] for brokered access and scoped rotation. Exclude credentials and user identifiers from evidence.

## Reference incident (grafana.megabyte.space, 2026-10-29)

A historical Authentik token was present but returned 403. The operator replaced it on the managed host and checked the response.
Recheck current issuer, scope and approval for any new incident.

## Cross-links

`[[oauth2-provider-discipline]]` (how to build OAuth) · `[[auth-permissions-security-supervisor]]` ·
`[[frontend-stack]]` · `[[public-front-door]]` · `[[remote-desktop-webtop]]` (web-desktop CF Access
single-sign-in) · `[[secret-provisioning]]` · `[[secrets-portable-resolution]]` ·
`[[cloudflare-native-provisioning]]`.
