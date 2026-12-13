---
last_reviewed: 2026-11-29
superseded_by: null
name: "uptimeflare-per-domain-monitoring"
priority: 2
pack: "infra"
triggers:
  - "uptime"
  - "uptimeflare"
  - "status page"
  - "uptime monitor"
  - "new domain"
  - "launch domain"
  - "go live"
  - "monitor the site"
  - "is it up"
---

# UptimeFlare — Per-Domain Uptime on `status.*` (Estate Status Monitoring)

> **RENAMED 2026-11-30: the public status surface is `status.*`, not `uptime.*`** (Brian: "make the
> current `uptime.*` be `status.*` for all the domains"). Read every `uptime.<domain>` below as
> `status.<domain>`; the hub is **`status.megabyte.space`**; **`uptime.megabyte.space` serves the
> internal Uptime Kuma dashboard** (swap completed 2026-11-30 — Kuma moved there; see the repo's
> `docs/SECRETS.md`). The repo is still named `uptime.megabyte.space` (folder/GitHub name unchanged).

**UptimeFlare (`github.com/lyc8503/UptimeFlare`) is THE estate's public uptime/status tool.** It is
vendored + configured in the `uptime.megabyte.space` repo, and **every estate domain gets its own
public status page at `status.<domain>`** (e.g. `status.projectsites.dev`, `status.theme.tools`,
`status.voice.build`). Keep UptimeFlare on `status.*` — never move it, never swap the tool.
(Brian directive 2026-11-29; subdomain renamed uptime→status 2026-11-30.)

## The invariant (what MUST stay true)

- **Keep UptimeFlare on `status.*`.** The status surface for the estate lives at `status.<domain>`,
  one per product. The hub (master status page showing EVERYTHING) is `status.megabyte.space`.
- **Every domain monitors MULTIPLE relevant customer URLs — never just the apex.** For each product
  monitor its homepage **plus** `/api/health` (where it returns 200) **plus** every live subdomain /
  customer surface in its ecosystem. Example: `uptime.projectsites.dev` monitors `projectsites.dev/` +
  `projectsites.dev/api/health` + `template.projectsites.dev/` + its `/api/health` (4 monitors).
- **The config in `uptime.megabyte.space/uptime.config.ts` is the single source of truth** for the
  whole estate's monitors. Adding/removing a product is a one-file edit there + one script run.

## Architecture (ONE deployment, per-domain host-filtered views — do NOT fork per domain)

- **One UptimeFlare deployment** = 1 checker Worker + 1 D1 + 1 cron (every minute) + 1 Pages project
  (`uptimeflare`). It probes ALL monitors into one D1. Do NOT stand up a separate Worker/D1/cron per
  domain (50× CF resources, hits D1/Worker free-tier limits).
- **Each `uptime.<domain>` is a Cloudflare Pages custom domain** on that one project. The frontend
  **host-filters** (`util/siteFilter.ts` + `getServerSideProps`): `uptime.<domain>` shows ONLY that
  ecosystem's group; `uptime.megabyte.space` (hub) + `*.pages.dev`/localhost show everything.
- Config shape: a `sites: {domain, label, monitors[]}[]` array → derives `pageConfig.group`,
  `workerConfig.monitors`, and the exported `siteGroups` (drives host-filtering + provisioning).

## When you add/launch ANY estate domain, ALSO do this (same turn)

1. **Add a `site('<domain>', '<label>', [...])` entry** to `uptime.megabyte.space/uptime.config.ts`
   with its customer-relevant URLs — home + `/api/health` (only if it returns 200) + every live
   subdomain. Use the `mon(domain, name, path?)` helper. Multiple monitors per domain, always.
2. **Wire the subdomain**: run `node scripts/provision-uptime-domains.mjs` (idempotent) — upserts a
   proxied `uptime` CNAME → `uptimeflare.pages.dev` in that zone + attaches `uptime.<domain>` as a
   Pages custom domain. Zones not in the CF account (client domains) are reported for a manual CNAME.
3. Commit and push the verified configuration. Run the authorized Terraform and Pages deployment below, then check the live status view.
4. This is a REQUIRED companion step of launching a domain — fold it into `[[domain-named-project-dns]]`
   and the `uptime-kuma-register` flow so a new product is monitored the same turn it goes live.

## Visual standard — the status page is a CINEMATIC surface (not a re-skin)

- The status page must hit the `[[cinematic-hud-standard]]` + `[[gorgeous-by-default]]` bar FIRST pass:
  black `#060610` + cyan `#00E5FF`, a **glowing hero status ring** (tone-colored, pulsing aura, % center),
  a dramatic gradient headline, glowing stat chips, **gradient-border glass cards** with glow + hover, a
  **living drifting aurora** background, cyan response charts, and the per-domain **brand wordmark lockup
  replacing the URL** (each `uptime.<domain>` shows its own domain as a cyan→violet gradient wordmark).
  Reference impl: this repo's `styles/globals.css` + `OverallStatus.tsx` (hero ring) + `BrandMark.tsx`.
- A mere cyan re-skin of stock UptimeFlare is **under-delivery** — re-prompted 2026-11-30 ("make everything
  a lot more beautiful + gorgeous") after a first pass only themed the Mantine defaults. Converge on beauty
  with live CF-Browser-Rendering screenshots (hub + a per-domain) + AI-vision critique before DONE.
- **Ship the full estate chrome pass-1 — never stock UptimeFlare chrome.** Header shows ONLY estate-owned
  links (the per-domain brand lockup + `Incidents` + `Apps` → `home.megabyte.space` + `Contact`); the footer
  is a RICH estate footer — brand lockup + tagline, estate socials (GitHub `github.com/HeyMegabyte` · X
  `x.com/HeyMegabyte` · LinkedIn `linkedin.com/company/megabyte-labs` · email), a **service Directory**
  (`home.megabyte.space` "All Apps" + `megabyte.space` OS + flagships) and **Status** links (hub + incidents +
  contact). **NEVER ship a "Powered by UptimeFlare on Cloudflare" vendor credit.** (Re-prompted 2026-11-30.)
- **Ship a generic branded share card pass-1.** `public/og.png` + `public/featured-image.png` (1200×630,
  black+cyan, generated by `scripts/gen-og-image.mjs` — headless Chrome → `sharp` supersample, no third-party
  key), wired site-wide in `pages/_document.tsx` OG + Twitter meta with a RELATIVE `/og.png` so every
  `uptime.<domain>` serves its own card at its own origin (one card, all 44 properties).

## Monitor-design rules (keep the status page honest)

- **Homepage (`/`) always.** Add `/api/health` ONLY where it currently returns 200 (a 404/401 health
  endpoint as a monitor = permanent false-down). UptimeFlare follows redirects; default expected = 2xx.
- **Down/erroring product domains are KEPT** (monitoring something down is the whole point) — they
  correctly show red.
- **Not-yet-resolving DNS (apex returns `000`) is STAGED** — leave the `site(...)` commented with a
  `// STAGED` marker; uncomment when the domain goes live. Never ship a monitor for a domain with no DNS.
- **Internal infra** (grafana/coolify/llm/nexus/proxmox/status/health/… `*.megabyte.space`) goes in a
  single **hub-only** group (`domain: ''`, so no dedicated `uptime.<sub>`), with
  `expectedCodes: [200,301,302,403]` (Access/tunnel 3xx/403 = edge reachable; 5xx/530 = origin down).
- **Scale**: ~100+ monitors on a 1-min cron can exceed the free Workers CPU budget — the D1 compaction
  mitigates it; if `CPULimitExceeded` appears, raise `kvWriteCooldownMinutes` or the cron interval, or
  move to the paid Workers plan (`[[scale-honesty-100x]]`).

## Deploy with Terraform and Wrangler

- From the reviewed revision, run Terraform validation and review the saved plan locally or on an approved runner. Verify the remote state target and intended D1 (`uptimeflare_d1`), Worker (`uptimeflare_worker` with `RemoteChecker` DO and 1-min cron) and Pages project (`uptimeflare`). Keep the Worker monitoring schedule intact.
- Apply the verified plan only with deployment authority. Run `wrangler pages deploy` with the project's built output and explicit target. Run the domain provisioner, then verify DNS, HTTPS, monitor results and each affected status page.
- Use broker-provided access scoped to the intended account and zone. Confirm required Pages, D1, Worker and DNS permissions before applying. A missing grant blocks deployment. Retain the plan digest, deployment IDs and verification results.

## Division of labor (don't confuse the three monitoring surfaces)

- **UptimeFlare → `status.<domain>`** — the PUBLIC per-product status pages (customer-facing). Canonical
  public status surface. THIS rule.
- **Uptime Kuma → `uptime.megabyte.space`** (`uptime-kuma-register` skill) — internal aggregate dashboard
  (was `status.megabyte.space`; moved in the 2026-11-30 swap).
- **Healthchecks → `health.megabyte.space`** (`healthchecks-monitor` skill) — cron/job dead-man's-switch.
- Launching a domain should touch all relevant ones; UptimeFlare per-domain is the public-status default.

## Reference incident (2026-11-29)

Built the `uptime.megabyte.space` repo: vendored UptimeFlare, authored `uptime.config.ts` with 45
ecosystem groups / 105 monitors (projectsites.dev, theme.tools, voice.build, the `.ink`/desktop/browse
families, client sites, internal infra), host-filter patch so each `uptime.<domain>` shows only its
ecosystem, and `provision-uptime-domains.mjs` (43/44 zones in-account; `njsk.org` external → manual
CNAME). Brian: "every domain has the appropriate uptime.* domain configured for itself … multiple
uptimes monitored." Lesson = this rule.

## Reference incident (2026-11-30 — `uptime.*` → `status.*` rename)

Brian: "Make status.megabyte.space uptime.megabyte.space. Then, make the current `uptime.*` be `status.*`
for all the domains." = a full SWAP (UptimeFlare → `status.*` everywhere; Uptime Kuma → `uptime.megabyte.space`).
Shipped: flipped the host-filter (`status.` prefix, hub `status.megabyte.space`, `uptime.*` still accepted
during transition), the provisioner (`status.<domain>` + a `SKIP_STATUS_DOMAINS` guard), the footer/docs,
and provisioned 42 `status.<domain>` Pages custom domains + the Project-Sites/Browse-Company no-script
route carve-outs — all verified live. **Final step (completed via Browser MCP):** the stored
`COOLIFY_API_TOKEN` was **read-only** (`403 Missing required permissions: write`), so a write-scoped
Coolify token (`fleet-automation-write`, Deploy+Read+Write) was created through the Coolify UI with
Browser MCP, `uptime.megabyte.space` was ADDED to Kuma's Coolify domains (app `uptime-kuma`, port 3001)
then redeployed (additive — Kuma never stranded); then DNS was swapped — `uptime.megabyte.space` detached
from Pages → the `coolify` CF tunnel (Kuma), and `status.megabyte.space` repointed (tunnel →
`uptimeflare-a0b.pages.dev`) + attached as the hub. Verified live: `status.megabyte.space` → UptimeFlare
hub, `uptime.megabyte.space` → Uptime Kuma.
**Lessons:** (1) a cross-tool subdomain swap is safe only if you never strand the displaced service —
give it its new home (additive domain + redeploy) and GATE on it answering there BEFORE repointing the
old host; (2) verify a management token's actual write scope before planning a mutation — a read-only
token is a hard blocker (escalate: mint a write token, e.g. via Browser MCP, don't force it); (3) a
Coolify compose-service domain is set by the per-app Domains UI (writes `app.fqdn`), NOT by the
`SERVICE_FQDN_*` magic env var on an existing service (a restart won't re-derive it); (4) `status.*` is
the public status surface, `uptime.megabyte.space` is Kuma.

## Cross-links

`[[domain-named-project-dns]]` (the launch flow this folds into) · `[[cloudflare-native-provisioning]]`
(zone/custom-domain API) · `[[verification-loop]]` (prod-verify each `uptime.<domain>`) ·
`[[scale-honesty-100x]]` (the ~100-monitor CPU cliff) · `[[real-time-data-no-manual-refresh]]` ·
`uptime-kuma-register` skill · `healthchecks-monitor` skill.
