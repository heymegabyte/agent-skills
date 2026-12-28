---
priority: 3
pack: "infra"
triggers: ["Infisical profile", "Infisical machine identity", "Infisical host identity", "infisical-profile-topology"]
---

# Infisical Profile Topology — Per-Repo(=Domain) + Per-Host, install.doctor-Provisioned

Secrets resolve through `get-secret` (zx) → **Infisical** (`app.infisical.com`, universal-auth) with a
narrow offline chezmoi-age fallback. The estate maps secrets to TWO axes: a **per-host machine identity**
and a **per-project profile whose name = the site's domain**. install.doctor provisions the host binding;
agent-skills + the project repo declare the thin per-repo variable set. (Brian directive, bz.rocks 2026-12-02.)

Cross-links: `[[secret-provisioning]]` · `[[fleet-secret-handling]]` · `[[secret-auto-provisioning]]` · `[[cloudflare-native-provisioning]]` · `[[domain-named-project-dns]]` · `[[secret-hygiene]]` · `[[cloudflare-lock-in-is-leverage]]` · `[[machine-recovery-repo]]`

## Independent LLC ownership

- Each LLC must be transferable on its own. Share provisioning code, keep control of resources separate.
- Keep Google Cloud projects, service accounts, federation and OAuth clients separate by LLC. Never depend on a central Google automation project.
- Use one Infisical organization, **Megabyte Labs**, with a dedicated project per property. Resolve the organization ID before matching a domain.
- For example, store post.vision OAuth details only in the `post.vision` project. Write to the requested environment only. Never replicate production entries across environments by default.
- Reuse the verified project ID on later runs. Record the shared organization as a handoff dependency. Never give a buyer access to another property.
- Scope each workload to its product and environment. The host defaults below cover host tools only. Never grant a shared host identity access to LLC projects by default.
- Record shared parents, billing, recovery contacts, domains and CI dependencies as unresolved until independent handoff is verified. Recheck ownership and grants after a transfer.

## The topology

- **GH repo name = the website domain** (`bz.rocks`, `projectsites.dev`, …) — the repo IS the project identity (extends `[[domain-named-project-dns]]`).
- **One Infisical project/profile per repo/domain** — carries that site's few project-specific vars (its own API keys/tokens).
- **One Infisical host identity per machine** — `<host>.megabyte.space` (e.g. `macos.megabyte.space`), bound in `~/.infisical.json` (`workspaceId`, `hostId`, `defaultEnvironment: "prod"`, `secretPath: "/"`). The host identity carries the BROAD shared set — the "mostly-loaded profile."
- **Hosts are mostly-loaded; projects are thin** — a dev host resolves the shared estate secrets via its host identity; an individual project repo adds only the handful of vars unique to it.

## get-secret resolution (the runtime contract)

- `get-secret NAME` → Infisical via the host identity's universal-auth (project `workspaceId`, env `prod`, path `/`). Client secret lives in the macOS keychain / `~/.config/infisical/universal-auth-client-secret`.
- Offline fallback is **host-scoped only**: `~/.local/share/chezmoi/home/.chezmoitemplates/secrets-<hostname>/` (age), for a tiny `offlineSecretNames` allowlist. The non-host `…/secrets/*` dir is the age SOURCE for provisioning INTO Infisical — **NOT a runtime resolver**: a key sitting only there is NOT resolvable by `get-secret`.
- Quarantined names (e.g. `CLOUDFLARE_API_KEY`) fail closed until a FRESH rotated value is installed (`[[cloudflare-native-provisioning]]`).

## install.doctor's job (auto-provision)

- On host bootstrap, install.doctor sets up the Infisical host identity, `~/.infisical.json` binding, and the universal-auth client secret so `get-secret` works with zero manual steps — the host comes up "mostly-loaded."
- Create the domain project inside the verified Megabyte Labs Infisical organization. Use a dedicated workload identity for approved reads. Keep host provisioning in install.doctor and variable names in the project repo.

## Google Cloud and Workspace credential bootstrap

Bind every bootstrap request to the verified legal entity, product, Google
project and parent, service account, and exact Infisical organization,
project, environment, and workload folder. Use the read-only install.doctor
Google and Infisical preflights with reviewed metadata. Their passing results
verify the destination. Verify workload access and denied cross-tenant access
separately through authorized, bounded provider calls.

Prefer short-lived federation or impersonation where the provider supports
it. If a downloadable service account key is necessary, obtain approval
for the exact account, use and destination. Send the value directly through
the approved secret broker without printing it, passing it as an argument,
or writing it to a workspace, recording, evidence file or Git. Verify
authorized retrieval and a non-destructive provider operation. Verify denial
from an unauthorized workload and rehearse rotation, revocation and recovery.

For workload boundary evidence, run
`install.doctor/scripts/check-infisical-workload-access.mjs` with the
reviewed target and control scopes. Use the documented synthetic canary in
each destination and inject distinct short-lived identity tokens through the
broker. Require successful reads in both workloads' own scopes before
evaluating reciprocal HTTP 403 results. Treat missing resources, expired
tokens, rate limits, and errors as unverified. An unexpected successful
cross-scope read blocks promotion until the access grants are corrected.
Record only the probe's status receipt. Qualify real Google operations and
credential rotation, revocation, and recovery separately.
Keep Google administrative credentials separate from application OAuth
client bindings and provider tokens.

Use supported provider APIs first. For authorized console-only steps,
use browse.tools and save a parameterized recipe after confirming the
result with exact provider readback. Recipes must validate origin, account,
project and callbacks, detect duplicates, redact values, and resume from a
verified checkpoint. Stop at provider-required reauthentication, consent and
administrator approval. Record only value-free outcomes and the exact next
checkpoint.

Host implementation and fixtures live in install.doctor at
`openspec/changes/qualify-google-credential-scope`. Post.vision owns its
application callback configuration and integration evidence. Missing scope
or provider access leaves credential creation pending.

## Adding a provider key the right way (e.g. a Fal key)

- Create the key at the provider, then load it into the right Infisical scope so `get-secret` resolves it:
  `infisical secrets set FAL_ADMIN_API_KEY="…" --projectId <workspaceId> --env prod` (host-shared set) OR the domain project.
- Never leave a provider key only in `…/.chezmoitemplates/secrets/*`, a committed `.env`, or a repo `.dev.vars` as the single source — those don't flow to `get-secret` on other hosts (`[[secret-hygiene]]`).

## CF-native media generation is the PREFERRED rail (no BYOK key needed)

- **MiniMax video models run on Cloudflare Workers AI / AI Gateway** — `minimax/h3` (text-to-video, 768P/2K) and a 480P/768P text + first/last-frame + reference-to-video model — **billed through Cloudflare**, callable via the AI Gateway REST API / Workers AI binding. Prefer this over a Fal/MiniMax BYOK key for video (`[[cloudflare-lock-in-is-leverage]]`).
- **Keyless path that WORKS today (proven bz.rocks 2026-12-03):** the **wrangler OAuth token** (`~/.wrangler/config/default.toml` `oauth_token`, scope `ai:write`, from `wrangler login`) authorizes `POST /accounts/<acct>/ai/run` for video gen — `bytedance/seedance-2.5` (quality rail), `minimax/hailuo-2.3`/`h3`, `lightricks/ltx-2-5-fast`, `flux-3-video` — returning a completed video URL, CF-billed, **no provider key**. The Infisical `CLOUDFLARE_API_TOKEN` is zone-scoped (401 on AI); the global key is quarantined.
- **Named-gateway routing** (`gateway.ai.cloudflare.com/v1/<acct>/bz-rocks/workers-ai/…`, for observability) ADDITIONALLY needs an **`ai-gateway:write`** token (the wrangler OAuth token lacks it → `/ai-gateway/gateways` 10000). Create the gateway in the dashboard or mint a scoped token, then set `CF_AI_GATEWAY=bz-rocks`. Until then `/ai/run` IS the Workers AI service the gateway fronts.
- **Fal AI IS a native AI Gateway provider** (`/ai-gateway/usage/providers/fal/`) — use BYOK per `[[cloudflare-native-provisioning]]` § AI Gateway BYOK ONLY for models that exist exclusively on Fal; otherwise prefer the CF-billed Workers AI MiniMax/video catalog.

## Anti-patterns

- Treating `…/.chezmoitemplates/secrets/*` as the runtime store — it's the provisioning source; `get-secret` reads Infisical.
- A provider key living only in one repo's `.dev.vars` — it won't resolve on CI/other hosts; load it into the host identity or domain project.
- Reaching for a Fal/MiniMax BYOK key when the CF-billed Workers AI MiniMax video catalog + a scoped CF token would do (CF-native, one credential, observable through AI Gateway).
- Using the zone-scoped estate token for Workers AI / AI Gateway (401) or resurrecting the quarantined global key instead of minting a scoped token.
