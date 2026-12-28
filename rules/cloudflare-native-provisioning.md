---
priority: 3
last_reviewed: 2026-12-21
superseded_by: null
name: cloudflare-native-provisioning
description: Use when provisioning Cloudflare DNS, Worker domains, Turnstile widgets or AI Gateway credentials with scoped access.
pack: "infra"
triggers:
  - "turnstile widget"
  - "provision cloudflare"
  - "cloudflare dns zone"
  - "cloudflare custom domain"
  - "cf rest api provision"
metadata:
  type: reference
---

# Cloudflare native provisioning

Verify account ownership and token scope before creating, changing or adopting Cloudflare resources.

- [MUST] Automation NEVER uses or falls back to the global API key. Use a [scoped API token](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/) through the approved injection path. An operator may install a FRESH global key as break-glass into the host workspace (password reveal); it stays out of automation code.
- [MUST] Mint credentials via the canonical scoped-token set + minting-token pattern, never ad-hoc: bootstrap one `API Tokens: Edit` token → `bin/provision-cloudflare-tokens.mjs` mints + stores `CLOUDFLARE_TOKEN_{ADMIN,DEPLOY,DNS,CACHE,AI,EDGE_SECURITY,BROWSER,SECRETS_STORE}`. Full lifecycle doctrine: `[[credential-automation]]`.
- Keep global API keys quarantined. Resolve only the scoped CLOUDFLARE_API_TOKEN reference for the approved account and operation. Keep token values outside profiles, prompts and images.
- Select the authorized account and exact zone. Verify the resource and required permissions before mutation. Read access alone cannot establish write permission.
- On a denial, check scope, identity and account. Stop the affected operation if access is missing. Never widen permissions automatically or log credentials, raw secret responses or authorization headers.
- Derive resource names from the project domain with dots replaced by hyphens. Respect product limits and confirm ownership using stable IDs. Preserve existing names on collision and record a disambiguated mapping.

## Customer AI Gateway credentials

- Use a gateway only for authorized product traffic. Internal development uses subscription CLIs and approved routing under `[[agent-provider-policy]]`.
- Enable gateway authentication. For [BYOK via API](https://developers.cloudflare.com/ai-gateway/configuration/bring-your-own-keys/), create the scoped Secrets Store entry named `{gateway_id}_{provider_slug}_{alias}` before creating the provider configuration.
- Verify gateway authentication, provider selection, budget and logging policy. Confirm an approved synthetic request and a denied unauthenticated request. Keep gateway tokens separate from provider credentials.

## Turnstile

- Reconcile the widget by account, project and permitted hostnames. Keep the public sitekey in client configuration and the minted secret in server-only secret storage.
- Validate each submission with [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Require success and the intended hostname and action. Tokens expire after 300 seconds and are single use.
- Use one UUID `idempotency_key` per validation attempt across transport retries. Reject invalid, expired or replayed submissions. Request a fresh challenge after expiry and withhold protected work during outages.
- Use test keys in isolated tests. Coordinate authorized secret rotation with the deployed verifier and confirm recovery before retiring old credentials.

## DNS and Worker exposure

- Follow `[[domain-named-project-dns]]`. Preserve existing service while delegation is pending. Reconcile DNS changes with an exact zone and record ID.
- Set `workers_dev = false` and `preview_urls = false` explicitly for a production origin. Verify alternate endpoints are inaccessible and check the public hostname directly.
- Bind `ASSETS` explicitly when calling `env.ASSETS.fetch`. Test asset and Worker response headers independently. For Cloudflare Fonts, verify actual stylesheet and font origins against CSP before widening policy.

## Analytics and email

- Use the approved PostHog Cloud region and project. Exercise consent-aware client events and isolated server capture separately. Keep project management tokens server-side.
- Verify the sending identity in the correct SES region. Preserve existing mail routing and check DKIM, SPF alignment and DMARC before enabling production delivery.
