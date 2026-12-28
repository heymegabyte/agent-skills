---
name: "credential-automation"
description: Use when provisioning, storing, rotating or auto-generating ANY API key / token / service-account / secret across the estate — so credential setup is automated, never re-derived.
priority: 2
pack: "core"
triggers:
  - "api key"
  - "service account"
  - "mint token"
  - "provision credential"
  - "store in infisical"
  - "automate secrets"
  - "pre-generate keys"
paths: []
metadata:
  type: reference
---

# Credential Automation — Mint · Store · Rotate · Verify, Never Re-Derive

The estate automates the WHOLE credential lifecycle. When any task needs a key/token/service-account/secret, follow this — don't re-invent it. Reusable provisioners live in `bin/provision-*` (`provision-cloudflare-tokens.mjs`, `provision-oauth.sh`, `provision-exa.sh`, `provision-analytics.mjs`); the secret store is Infisical via `get-secret` (read) + `infisical secrets set` (write). Cross-links: `[[cloudflare-native-provisioning]]` · `[[infisical-profile-topology]]` · `[[secret-auto-provisioning]]` · `[[fleet-secret-handling]]` · `[[oauth-client-provisioning]]` · `[[goal-hook-unsatisfiable-terminus]]`.

## The write-identity prerequisite (the #1 gap)

- Automated secret WRITES need a write-capable Infisical identity. The per-host read identity `get-secret` uses is deliberately READ-ONLY (write → 403); it cannot store anything.
- Write path = the logged-in `infisical` user session (`infisical secrets set --file <0600 .env> --projectId <workspaceId> --env prod --path /`), OR a dedicated write-capable machine identity. Provision the write identity once (operator) so writes automate forever.
- NEVER pass a secret value on argv/stdout. Move values only via a `0600` temp file (`--file`) or stdin, then delete. `get-secret` stays the read path.

## Cloudflare: minting-token → canonical scoped set (NEVER the global key for automation)

- The global API key is the automation anti-pattern (unscoped, un-rotatable). Bootstrap ONE `API Tokens: Edit` minting-token (dashboard, 30s, no password), store it as `CLOUDFLARE_TOKEN_ADMIN`, then mint the rest by API.
- Run `bin/provision-cloudflare-tokens.mjs` (`CF_MINT_TOKEN=<minting-token>` or operator-installed `CLOUDFLARE_API_KEY`+`_EMAIL`): idempotent, mints + stores the canonical per-service set, prints names+scopes only. `--dry` previews.
- Canonical set (least-privilege, one per purpose): `CLOUDFLARE_TOKEN_{ADMIN, DEPLOY, DNS, CACHE, AI, EDGE_SECURITY, BROWSER, SECRETS_STORE}`. These close the recurring gaps (Cache Purge, AI Gateway: Edit). Tighten resources from `*` to specific account/zone once stable.
- The global key is operator break-glass only: an operator may install a FRESH one (password reveal) into the host workspace, but automation uses the scoped set, never the global key fallback.

## Per-vendor service-account/API-key creatability (auto-provision what you can)

- **API-creatable → auto-provision** (fold into `bin/provision-<vendor>`): Cloudflare tokens, Neon API keys, Stripe restricted keys, Sentry DSN+token, PostHog project keys, AWS/SES IAM principals, Turnstile widgets, VAPID keypairs.
- **Dashboard/console-only → the documented ONE human step** (surface once, never loop — `[[goal-hook-unsatisfiable-terminus]]`): Google + GitHub OAuth client secrets, Square tokens, the CF global-key password reveal, GitHub fine-grained PATs.
- **Self-generable → always auto-generate** (`openssl rand`, keypair gen): `SESSION_SECRET`, `*_HMAC`/`SIGNING_KEY`, CSRF/JWT secrets, `BETTER_AUTH_SECRET`, webhook-signing, VAPID — per `[[secret-auto-provisioning]]`.
- Prefer OIDC / workload-identity federation (GitHub Actions OIDC → CF; CF Access service tokens) over long-lived keys wherever the surface supports it.

## Safety + verification (non-negotiable)

- **Check-before-set.** Never auto-overwrite a possibly-live secret (e.g. `wrangler secret list` before setting `SESSION_SECRET` — overwriting wipes sessions). Set a self-generable only when provably ABSENT. Never auto-replace a `*_ENCRYPTION_KEY`.
- **Verify after store** (negative control): prove the new secret RESOLVES via `get-secret` AND that a revoked/wrong one FAILS — per `[[verify-against-source-of-truth]]`. A store call succeeding ≠ the credential works.
- Scope every minted token to least privilege + a TTL/expiry + a documented revoke path (`[[kill-switch-covenant]]`). Rotate load-bearing vendor secrets ≤90d.

## New-project / new-service default (so it's automatic)

- Spinning up a domain/app/AI service: the provisioner creates D1/KV/R2 + mints the scoped CF token + seeds self-generable secrets + creates Sentry/PostHog/DNS from the folder name, storing each in Infisical. Only dashboard-only creds (OAuth client secrets) remain a surfaced one-step.
- Reusable provisioning code lands in `agent-skills/bin/provision-*`; reusable host wiring in `install.doctor`; the doctrine stays here.
