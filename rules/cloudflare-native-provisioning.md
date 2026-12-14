---
priority: 3
last_reviewed: 2026-06-29
superseded_by: null
name: cloudflare-native-provisioning
description: Provision Cloudflare-native products (Turnstile widgets, DNS zones + records, custom domains) programmatically via the CF REST API using a scoped Bearer CLOUDFLARE_API_TOKEN (the global CLOUDFLARE_API_KEY is QUARANTINED estate-wide) — never hand-create in the dashboard or ask the user for keys CF itself mints.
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

Cloudflare-native products are provisionable by API — do NOT ask the user for a key/secret that CF itself issues, and do NOT hand-create in the dashboard. Account id: `GET /accounts` (or `get-secret CLOUDFLARE_ACCOUNT_ID`).

> **⛔ The global key is QUARANTINED estate-wide (2026-11-29).** `get-secret CLOUDFLARE_API_KEY` fails closed — it's in `quarantinedSecretNames` in `get-secret` after an exposure incident ("present only so an operator can rotate/revoke at the provider"). **Do NOT assume the global key works, do NOT resurrect the old value (it's burned), and do NOT de-quarantine it without a fresh rotated key installed first** (secret-rotation = `autonomous-engineering` approval-required). **Default to a scoped token: `Authorization: Bearer $(get-secret CLOUDFLARE_API_TOKEN)`.** Verify the token's scope for the task (`GET` the target resource → 403 = missing permission); a token can't be self-minted/-widened without API-Tokens:Edit (which only the global key has), so a scope gap is a Brian dashboard action (<https://dash.cloudflare.com/profile/api-tokens>). The legacy global-key header pair `X-Auth-Email: $CLOUDFLARE_EMAIL` + `X-Auth-Key: $CLOUDFLARE_API_KEY` (email `blzalewski@gmail.com`) works ONLY after rotation + de-quarantine. Reference: `uptime.megabyte.space/docs/SECRETS.md`.

<!-- grow-ok -->
<!-- growth 2026-10-04: AI Gateway domain-naming convention + BYOK provisioning (Brian directive) -->

## Naming convention — derive EVERY per-project CF resource name from the project DOMAIN

**Dots → hyphens.** A project's AI Gateway (and its other per-project CF resources, by default) is named after its domain: `megabyte.space` → `megabyte-space`, `projectsites.dev` → `projectsites-dev`, `ask.megabyte.space` → `ask-megabyte-space`. Never invent ad-hoc names (`megabyte-os`, `cloudflare-megabyte-space`, `bridge`) — the domain IS the name, so the resource is self-describing and collisions are impossible. Inherited an off-convention name? Rename it (recreate under the domain-derived name → migrate BYOK secrets + code refs → delete the old) AND update the project repo's gateway ref (`AI_GATEWAY_NAME`, `aiGateway.name`) the same turn.

## AI Gateway BYOK (bring-your-own provider key) via REST API

All THREE are required — missing any one fails as a misleading `Authentication Fails (governor)` / 401:

1. **Secrets-Store secret** named `{gateway_id}_{provider_slug}_{alias}` (e.g. `megabyte-space_deepseek_default`), **scope `ai_gateway`** (NOT `workers`, NOT `ai-gateway`): `POST /accounts/{acct}/secrets_store/stores/{store}/secrets` body `[{name,value,scopes:["ai_gateway"]}]`. Provider slug = the gateway path segment (`deepseek`,`ideogram`,`openai`…). The NAME is the link — no separate provider-config call.
2. **Gateway `authentication:true` AND `store_id` set** to the Secrets-Store id — set via **`PUT`** the gateway (PATCH silently ignores `store_id`; an empty `store_id` means the gateway can't find its BYOK keys). The dashboard sets it automatically; the API does not.
3. **An "AI Gateway Run" token** in `cf-aig-authorization: Bearer` on each request (create via `POST /accounts/{acct}/tokens` with that permission group). Then `POST gateway.ai.cloudflare.com/v1/{acct}/{gw}/{provider}/…` with NO provider key — the gateway injects the stored one. Allow ~1–5 min Secrets-Store propagation before the first success.

**Unified Billing covers only OpenAI/Anthropic/Google/xAI/Groq** — DeepSeek, Ideogram, etc. are routeable but BYO-key (see `[[logo-generation]]`). Reference: ask.megabyte.space session, 2026-10-04 (`projectsites-dev` + `megabyte-space`).

## Turnstile (CAPTCHA) — keys are CF-minted, retrieve via API (njsk.org, 2026-06-27)

- **Create a widget** → returns the **sitekey** (public, → build var e.g. `VITE_TURNSTILE_SITEKEY`) AND the **secret** (→ `wrangler secret put TURNSTILE_SECRET_KEY`):
  `POST /accounts/{acct}/challenges/widgets` `{"name":"…","domains":["njsk.org","www.njsk.org","<worker>.workers.dev"],"mode":"managed"}`
- The create response shows the secret ONCE. If you mask/lose it, **rotate** to get a fresh value and pipe straight into wrangler (never echo it):
  `POST /accounts/{acct}/challenges/widgets/{sitekey}/rotate_secret {"invalidate_immediately":true}` → `.result.secret` → `printf '%s' "$SECRET" | npx wrangler secret put TURNSTILE_SECRET_KEY`.
- Sitekeys are PUBLIC (embedded in client HTML) — safe to commit to `.env.production`. Secrets are Worker secrets only.

## ⚠️ `routes` in wrangler.toml disables workers.dev — set `workers_dev = true` (incident njsk.org 2026-06-28)

- Declaring ANY `routes`/`custom_domain` block in `wrangler.toml` makes Wrangler default **`workers_dev = false`** — the `<worker>.<subdomain>.workers.dev` URL starts returning **404 on EVERY path** (homepage, `/api/health`, all routes). If the custom domain's zone isn't active yet (NS not flipped), workers.dev was the ONLY live URL → the whole site goes dark silently.
- **ALWAYS add `workers_dev = true` in the same edit that adds `routes`** when the custom-domain zone is still pending. Custom domains stay staged and activate on NS flip; workers.dev keeps serving meanwhile.
- **HTTP-verify the LIVE URL after ANY routing/wrangler.toml change** — not just the deploy "Success" line or an API check. `curl -s -o /dev/null -w '%{http_code}' https://<worker>.workers.dev/` MUST be 200. A deploy that succeeds can still 404 the whole site (incident: njsk.org ran dark across ~3 deploys because only the CF-API custom-domain attach was verified, never an HTTP GET of workers.dev).
- Recovery: add `workers_dev = true` → `wrangler deploy` → site 200 in seconds (`wrangler rollback` also works).

## DNS zones + records + Worker custom domains — all API

- Create zone: `POST /zones {"name":"njsk.org","account":{"id":"{acct}"},"type":"full"}` → returns `name_servers` (give those to the user for the registrar). Zone is **pending** until NS flip — records + custom domains can be PRE-STAGED on a pending zone and activate automatically when it goes active.
- Add records: `POST /zones/{zone}/dns_records {"type":"TXT","name":"…","content":"…"}`.
- Worker custom domains: add `routes = [{ pattern = "njsk.org", custom_domain = true }, …]` to `wrangler.toml` + `wrangler deploy` — CF provisions the proxied DNS + TLS for the custom domain when the zone is in the same account.

## PostHog — CLOUD-HOSTED, not self-hosted (exception to the self-host default)

- Per Brian (2026-06-27): PostHog is one of the FEW services we do NOT self-host — we use **PostHog Cloud** (US region: ingestion `https://us.i.posthog.com`, assets `https://us-assets.i.posthog.com`). Do not stand up a self-hosted PostHog.
- Public project key `phc_…` is client-embedded by design (build-env-gated `VITE_POSTHOG_KEY`); the personal API key is a secret.
- A **PostHog MCP** is connected — verify ingestion by querying the backend (`$pageview` trends), NEVER by headless browser (posthog-js bot-filters automation → 0 events is an artifact, not a bug). Cross-ref ``auto-meta-work`` § PostHog.

## SES email auth caveat

- SES domain identity (DKIM/SPF/DMARC) lives on the SENDING domain's zone. Check `BRAND.email` first — if the site domain ≠ sending domain (e.g. njsk.org site sends from @njsoupkitchen.org), the records belong on the sending domain's zone, which may differ from the site zone. Surface the mismatch to the user before staging DKIM.

## Workers assets: `binding = "ASSETS"` is NOT implicit + CF Fonts needs `font-src 'self'` (claude.megabyte.space, 2026-10-03)

- A `[assets]` block WITHOUT `binding = "ASSETS"` deploys the asset layer but exposes NO `env.ASSETS` — any worker code calling `c.env.ASSETS.fetch(...)` (typically `app.notFound`) throws → every unknown path 500s. The deploy "Success" output lists bindings — if `env.ASSETS — Assets` is absent, the fetch WILL crash. Static (non-SPA) sites with a `404.html` should also set `not_found_handling = "404-page"` (styled 404 + real 404 status), never `single-page-application`.
- Zone-level **Cloudflare Fonts** rewrites Google Fonts to FIRST-PARTY `/cf-fonts/*.woff2` — a CSP of `font-src https://fonts.gstatic.com` (no `'self'`) blocks every font with console CSP violations that curl can never see. Pair `font-src 'self' https://fonts.gstatic.com`; CF Web Analytics beacon additionally needs `script-src https://static.cloudflareinsights.com` + `connect-src https://cloudflareinsights.com`. Keep `_headers` AND the worker secureHeaders CSP in sync — the asset layer serves `/` from `_headers`, the worker serves its own routes. Hardcoded `fonts.gstatic.com/s/...` preload URLs rot (Google rotates paths) and are useless under CF Fonts — delete them.
