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

The DEFAULT human sign-in methods across the estate (Brian directive 2026-10-29). Public apps
offer Google + GitHub + email magic-link; non-public/internal services sign in through **Authentik**
(authentik.megabyte.space) federated to Google, jumping STRAIGHT to the Google page. This governs
WHICH sign-in methods a human gets; `[[oauth2-provider-discipline]]` governs how you BUILD OAuth,
`[[login-screen-webgl]]` how the screen LOOKS, `[[public-front-door]]` where `/login` sits.

## Public apps (customer-facing) — `/login` canonical route & `@theme-tools/ui` `<CanonicalLogin />` template

- [MUST] The canonical login route across all projects is **`/login`** by default (never `/sign-in` or `/sign-up` as the primary route; legacy `/sign-in` and `/sign-up` paths must redirect to `/login` preserving query parameters such as `?next=` and `?error=`).
- [MUST] Every public app offers these three human sign-in methods in the `/login` UI: **Google OAuth**, **GitHub OAuth**, and **email magic-link** (passwordless), plus a **username/password endpoint (`POST /api/auth/password` / `POST /api/auth/test-login`) strictly for automated testing (never rendered in the visible UI)**.
- [MUST] Source the `/login` UI from `@theme-tools/ui/primitives` (`<CanonicalLogin />` / `<AuthLoginTemplate />`) rather than hand-rolling per-project login cards.
- [SHOULD] Magic-link is the no-OAuth fallback for users without a Google/GitHub account — never the only method. Implement via the app's auth layer (Better Auth / the estate auth rail), not hand-rolled.
- [MUST] The three buttons live on the `/login` screen (`[[public-front-door]]` keeps the apex public, the app behind `/login`); style per `[[login-screen-webgl]]`.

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

## Non-public / internal services (Coolify, Proxmox, Grafana, admin tools) — Authentik → Google

- [MUST] Internal services authenticate through **Authentik** (authentik.megabyte.space) as the IdP,
  federated to Google via a Google OAuth **Source** — one estate login, not a per-service password.
- [MUST] **Jump STRAIGHT to the Google page** — skip Authentik's "pick a provider" chooser. Mechanisms,
  best-first: (1) point the service's login at the source-login deep-link
  `…/source/oauth/login/<google-source-slug>/?next=<app>`; (2) an identification-stage flow whose only
  source is Google with auto-redirect. Verify the real redirect lands on `accounts.google.com`, not the
  Authentik form.
- [SHOULD] Where a service can't federate through Authentik, fall back to **Google + GitHub SSO**
  directly on that service — or as close to Google-first as its auth supports. Never leave it on a
  local admin password.
- [MUST] Gate the service host at the edge too (Cloudflare Access / tunnel) — Authentik SSO is the app
  login, not a substitute for network gating (`[[public-front-door]]`, `[[remote-desktop-webtop]]`).

## Headless setup — have the admin keys FIRST

- [MUST] Before wiring SSO, confirm the admin keys exist in `get-secret` so it's configurable headlessly:
  a VALID `AUTHENTIK_API_TOKEN` (presence ≠ valid — test `GET /api/v3/core/users/me/` → 200), plus the
  Google + GitHub OAuth **client** creds (`GOOGLE_OAUTH_CLIENT_ID/SECRET`, `GITHUB_OAUTH_CLIENT_ID/SECRET`).
- [MUST] A dead/expired `AUTHENTIK_API_TOKEN` is refreshed headlessly, NOT by asking the human: Authentik
  runs on the Coolify host, so mint a named API token via `docker exec <authentik-server> ak shell`
  (create a non-expiring `intent=api` Token on a superuser), persist to the vault, round-trip-verify.
- [MUST] Only the GENUINELY vendor-minted step needs the human: registering the Google/GitHub OAuth
  **app** in the Google Cloud / GitHub console (the one-time client_id/secret). Everything downstream —
  Authentik sources, providers, applications, flows, per-service wiring — is API-provisionable + reversible,
  so do it (`[[secret-provisioning]]` source-exhaustion before asking; `[[cloudflare-native-provisioning]]`).
- [MUST] Secrets NEVER echoed/committed/logged — redacted fingerprints only (`[[secret-provisioning]]`).

## Anti-patterns

- A public app with only email+password, or missing any of Google / GitHub / magic-link.
- An internal service left on a local admin password when Authentik federation was available.
- Authentik SSO that dumps the user on the provider-chooser instead of jumping straight to Google.
- Asking the human to "create an Authentik token" when it's mintable headlessly on its host.
- Treating app-level SSO as a replacement for edge gating (CF Access / tunnel).

## Reference incident (grafana.megabyte.space, 2026-10-29)

The vault's `AUTHENTIK_API_TOKEN` 403'd (present-but-dead); Authentik (`goauthentik/server:2025.6.3`)
runs on the same Coolify host as Grafana, so a fresh `intent=api` token was minted via `ak shell`,
persisted, and verified (200) — headlessly, no human. Grafana (an internal service) is wired to
Authentik→Google per this rule; the Google/GitHub OAuth client registration is the only human step.

## Cross-links

`[[oauth2-provider-discipline]]` (how to build OAuth) · `[[auth-permissions-security-supervisor]]` ·
`[[login-screen-webgl]]` · `[[public-front-door]]` · `[[remote-desktop-webtop]]` (web-desktop CF Access
single-sign-in) · `[[secret-provisioning]]` · `[[secrets-portable-resolution]]` ·
`[[cloudflare-native-provisioning]]`.
