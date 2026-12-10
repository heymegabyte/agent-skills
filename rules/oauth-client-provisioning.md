---
name: "oauth-client-provisioning"
description: "How to provision Google + GitHub 'Sign in with …' OAuth clients for any project — no creation API exists, so mint-once + reuse one shared estate client, wired by bin/provision-oauth.sh."
last_reviewed: 2026-12-09
superseded_by: null
priority: 3
pack: "platform"
triggers:
  - "oauth"
  - "google client id"
  - "GOOGLE_CLIENT_ID"
  - "GOOGLE_CLIENT_SECRET"
  - "sign in with google"
  - "github oauth"
  - "oauth client"
  - "social login"
paths: []
---

# OAuth Client Provisioning (there is NO creation API — automate around it)

Provisioning a "Sign in with Google / GitHub" web OAuth client is a recurring blocker. Verified reality (2026): **neither vendor exposes a public API to CREATE a web OAuth client** — the credential-GENERATION step is irreducibly manual, but everything around it is automated by `bin/provision-oauth.sh`.

Cross-links: `[[secret-provisioning]]` · `[[secret-auto-provisioning]]` · `[[infisical-profile-topology]]` · `[[cloudflare-native-provisioning]]` · `[[domain-named-project-dns]]` · `[[tool-design-as-api]]` · `[[browser-automation-routing]]`

## The constraint (don't waste time looking for an API)

- **Google**: client creation is Console-only under the **Google Auth Platform → Clients** (`console.cloud.google.com/auth/clients`). `gcloud iam oauth-clients` is **Workforce-Identity-Federation only** — NOT consent-screen web apps. Service accounts are scriptable but are machine-to-machine, not user sign-in. (Reconfirmed 2026.)
- **GitHub**: classic **OAuth Apps have no creation API** (`github.com/settings/applications/new` only). (GitHub *Apps* have a manifest flow, but migrating a consumer login to a GitHub App is a bigger change — not the default.)
- So: **mint the client ONCE**; never hand-wire secrets per project again.

## The estate pattern — mint once, reuse everywhere (the real automation)

- **One shared estate OAuth client** holds MANY authorized redirect URIs. Mint it once, store its id/secret in the broker as `GOOGLE_OAUTH_CLIENT_ID` / `GOOGLE_OAUTH_CLIENT_SECRET` (+ `GITHUB_OAUTH_CLIENT_ID` / `_SECRET`), then **every new project reuses it** — the per-project work collapses to one `wrangler secret put` + adding that project's callback URI to the shared client.
- All estate apps use the SAME callback path (`https://<domain>/api/auth/{google,github}/callback`), so a new domain = add ONE redirect URI to the shared client (a 10-second Console edit) — or pre-register a batch of known domains up front.
- **Tradeoff:** the shared client shows ONE consent-screen brand. When a product needs its OWN branded consent screen, mint a per-project client instead (same tool, `set` without `--shared`); the generation is still the one manual Console step.

## The tool — `~/.agentskills/bin/provision-oauth.sh`

- `provision-oauth.sh wire` — resolve the shared estate creds from the broker → `wrangler secret put` the Worker secrets the app expects (`GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`) → verify. Domain auto-derived from `wrangler.toml` (route pattern / `APP_URL`) or `--domain`. **This is the per-project one-command path.**
- `provision-oauth.sh set <google|github> --id <X> --secret <Y> [--shared]` — persist + wire a freshly-minted client (`--shared` also writes it to the broker as the reusable estate client).
- `provision-oauth.sh verify` — curl `/api/auth/{google,github}` live; a configured provider 302s to `accounts.google.com` / `github.com/login/oauth`, an unconfigured one 302s to `/login?error=*_unconfigured`.
- `provision-oauth.sh checklist` — prints the exact one-time Console/Settings steps + the exact redirect URIs for the project's domain.
- Secrets are piped to wrangler, never echoed (`[[secret-hygiene]]`); CF auth comes from `CF_API_TOKEN` in the broker.

## The generation step (the irreducible manual bit — or browser-automate it)

- **Default:** run `provision-oauth.sh checklist` → do the ~1-minute Console/Settings creation → `provision-oauth.sh set … --shared` → done forever (future projects use `wire`).
- **Browser automation (when you truly want it hands-off):** drive the user's SIGNED-IN Chrome through the Console with `browsermcp` / `cua-driver` per `[[browser-automation-routing]]` (the consoles need the user's authenticated session + make brand/consent decisions, so this is an assisted, authorized flow — never blind). The scrape target is the client-id + client-secret shown once in the creation dialog, piped straight into `provision-oauth.sh set`.

## Anti-patterns

- Searching for / building on a non-existent Google OAuth-client creation API (it's Console-only).
- Minting a brand-new client per project when a shared estate client + one redirect URI would do.
- Hand-running `wrangler secret put` per project instead of `provision-oauth.sh wire`.
- Leaving a minted client's secret only in a project `.dev.vars` — persist it to the broker (`--shared`) so every host/CI + future project resolves it (`[[infisical-profile-topology]]`).
