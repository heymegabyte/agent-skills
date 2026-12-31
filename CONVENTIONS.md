# Conventions

Shared constants and patterns. Reference instead of re-deriving.

## TypeScript engineering

Match the compiler and lint profile to the project's pinned runtime.
Resolve declarations and consumers before changing a public contract,
then verify the packed export or deployed revision at its actual entry point.
Use [code style](rules/code-style.md) for profile selection and semantic
changes, [contract verification](07-quality-and-verification/contract-testing.md)
for boundary checks, and [release verification](08-deploy-and-runtime-verification/changelog-and-releases.md)
for package evidence.

## Brand Tokens

Use the brand section of the [standards kernel](_kernel/standards.md). Sora is the body face and Space Grotesk is the heading face.

### Identity

- **Handle** — HeyMegabyte
- **Email** — hey@megabyte.space

### GitHub orgs

- **Products** — HeyMegabyte
- **Skills** — `heymegabyte/agent-skills`. Confirm the checkout remote before changing a shared catalog or template.
- **Skills + templates** — megabytespace

### Repos

- **Template** — `heymegabyte/theme.tools/templates/master-site-template`
- **Infra configs** — `ProfessorManhattan/proxmox-configs`, `coolify-configs`

Dark theme FIRST. Purple for cosmic/space only.

## Domain inventory

Historical project names for routing. Verify ownership and current deployment scope before acting.

- megabyte.space
- projectsites.dev
- fundl.ink
- gitl.ink
- deskl.ink
- thebestsites.com
- install.doctor
- item.link
- socia.link
- onionl.ink
- all-hands.dev
- dreame.dev
- soupl.ink
- grantl.ink
- ccpaterson.org
- lonemountain.global
- nyfoldingbox.com
- ghost.megabyte.space
- musicblobs.com
- videoblobs.com
- bestwebapps.net
- enviedsolutions.com
- coolwebsites.cc
- ticketmenot.com
- lovewebsites.org
- jumpusb.com
- uniquefood.us
- strictlint.com
- zalewski.bio

## Stack

Treat this stack as repository policy. Verify installed releases, package names and available features from the consuming project before implementation.

- **Hosting** — Cloudflare Workers and Hono. Check the lockfile and supported runtime for each deployment.
- **Frontend** — React 19 + Vite + `ui.theme.tools` (`@theme.tools/ui` + `@theme.tools/themes` + `@theme.tools/blog`) exclusively for ALL sites, apps, dashboards, admin consoles, calendars, and portals (NO Angular / NO Spartan UI / NO dual-framework splits)
- **Mobile** — Capacitor 8
- **Database** — D1 / Neon
- **ORM** — Drizzle v1 migration target. Confirm the installed release, driver and migrations before using version-specific APIs.
- **Validation** — Zod 4
- **Auth** — Better Auth by default. Preserve existing Clerk M2M integrations and established self-hosted identity contracts.
- **Payments** — Stripe with Link by default, Billing for subscriptions and Connect for payouts. Use Square only on request. Check the [API version](https://docs.stripe.com/api/versioning) and account fees before planning an upgrade.
- **Email** — Amazon SES (sole transactional rail) + Listmonk (bulk); SendGrid break-glass
- **Jobs** — Inngest v4 / CF Workflows v2
- **Runtime** — Node 24 or Bun 1.4+ are project targets. Native [TypeScript stripping](https://nodejs.org/api/typescript.html) does not check types. Run the project type checker separately.
- **Language and tests** — TypeScript 7, Playwright 1.63+ and Vitest 5 are targets. Record the versions actually installed from the lockfile.
- **Lint** — oxlint + ESLint + Prettier (never Biome)
- **Observability** — Sentry (server-side `@sentry/cloudflare`) on every Worker = estate baseline (Brian 2026-10-04) + PostHog + Workers Tracing (solo); enterprise adds GA4/GTM + Axiom + **Langfuse Cloud (`2500ms` fail-open circuit breaker via `@theme.tools/telemetry` / `langfuse-safe.ts`)**
  - **Sentry project naming: slug = repo folder name with dots → dashes** (one project per app, org `megabyte-labs`). `deskl.ink` → `deskl-ink`; `projectsites.dev` → `projectsites-dev`; `pdf.megabyte.space` → `pdf-megabyte-space`. Never drop the TLD, never use a custom alias.
- **Shared Utilities & Cross-Site Engines Home** — `@theme.tools` (`heymegabyte/theme.tools`) is the **single canonical home for ALL shared utilities, UI components, themes, and Cloudflare-native cross-site engines**. Always name `@theme.tools/*` packages by **what they are** (capability/domain noun), never after an upstream vendor brand. Never duplicate reusable logic per site; always import from or upstream into the **28 Default `@theme.tools` Libraries** (`rules/theme-tools-canonical-components.md`):
  - **Tier 1 — Core Workspace Packages (5)**: `@theme.tools/themes` (OKLCH DTCG tokens), `@theme.tools/ui` (`ui.theme.tools` `<tt-*>` elements), `@theme.tools/blog` (DataForSEO v3 + APA citation ledger + PlateJS), `@theme.tools/catalog` (SHA-256 compatibility manifests), `@theme.tools/testing` (16-state Visual State Matrix + 10-lens Micro-Critique verifier).
  - **Tier 2 — CF-Native Absorbed Open-Source Engines (15)**: `@theme.tools/workflows` (workflow automation + trigger/action pieces + React Flow DAG), `@theme.tools/integrations` (unified OAuth2/PKCE connectors + DO refresh locks + 2-way sync), `@theme.tools/social` (multi-network social media scheduler & thread splitter), `@theme.tools/scheduling` (edge calendar booking & availability solver), `@theme.tools/signing` (WebCrypto PDF e-signature & audit seal), `@theme.tools/forms` (conversational multi-step forms & micro-surveys), `@theme.tools/links` (`<5ms` KV shortlinks, QR & attribution), `@theme.tools/keys` (scoped API keys & DO sliding-window ratelimit), `@theme.tools/notifications` (in-app notification bell + SES/Listmonk router), `@theme.tools/crm` (edge CRM & kanban deal/donor pipeline), `@theme.tools/inbox` (`Cloudflare Agents` + Email Routing support helpdesk), `@theme.tools/billing` (integer micro-USD usage metering & DO credit wallet), `@theme.tools/status` (synthetic probes & `/status` badges), `@theme.tools/kb` (AI Search `/docs` & `/changelog`), `@theme.tools/dataplane` (watermarked PDF data rooms).
  - **Tier 3 — Foundational Cross-Site Utility Libraries (8)**: `@theme.tools/telemetry` (7-rail observability + Langfuse `2500ms` fail-open), `@theme.tools/auth` (Better Auth + Infisical Agent Vault + RBAC), `@theme.tools/flags` (D1/KV `feature_flags` + `isFlagOn()`), `@theme.tools/agent-ui` (`Cloudflare Agents` + `AG-UI` + `json-render` + `MCP Apps`), `@theme.tools/seo-geo` (dynamic OG images, JSON-LD, `sitemap.xml`/`llms.txt`), `@theme.tools/media-video` (Remotion storyboards + CF Containers render), `@theme.tools/crawl-research` (SSRF-safe scraper + DataForSEO + Form 990/Wayback), `@theme.tools/i18n-a11y` (ACS B16001 locale + WCAG 2.2 AA contrast & `0.333s` motion).

## Legacy Angular projects

Maintain existing consumers against their actual [supported Angular version](https://angular.dev/reference/releases). Use the [update guide](https://angular.dev/update-guide) for migrations. Keep new application surfaces on the unified React and Vite stack.

## TypeScript compiler selection

Check the pinned compiler, editor service and type-aware lint versions separately. Run the repository's [strict profile](https://www.typescriptlang.org/tsconfig/strict.html) and test declarations in a consuming package. Verify flags against the installed compiler. Measure clean and incremental build changes on the same inputs before claiming a speedup.

## Drizzle v1 Patterns

- `sqliteTable` for D1
- Plural snake_case tables (`users`, `blog_posts`)
- `$inferSelect` / `$inferInsert` for types
- `createInsertSchema` / `createSelectSchema` for Zod (now `drizzle-orm/zod` — no separate `drizzle-zod` package)
- Use the [D1 batch API](https://developers.cloudflare.com/d1/worker-api/d1-database/) for ordered statements in one transaction. A failed statement rolls back the batch. Omit explicit SQL transaction control.
- Bind values to prepared statements for repeated queries.
- Enable [Node.js compatibility](https://developers.cloudflare.com/workers/runtime-apis/nodejs/) only when required by the dependency graph. Verify the compatibility date and exercise each required API in Workers.

### v1 migration

Read the [Drizzle migration guide](https://orm.drizzle.team/docs/upgrade-v1) and match [schema exports](https://orm.drizzle.team/docs/zod) to the installed release. Preserve migration history and evaluate generated SQL against a disposable copy before changing the target database.

## Workers limits and storage

- Check the target plan, trigger and compatibility date against [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). Budget CPU separately from elapsed time. Verify artifact size, memory, subrequests and static asset counts against the actual build.
- Check [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) per database and account. For [replicated reads](https://developers.cloudflare.com/d1/best-practices/read-replication/) use sessions for consistency. Measure latency and verify read-after-write behavior.
- Review [Vectorize constraints](https://developers.cloudflare.com/vectorize/platform/limits/) for dimensions, result counts and metadata. Budget [Workflows steps and retries](https://developers.cloudflare.com/workflows/reference/limits/) against the configured deployment.

## Containers and Agents

- Use [Containers](https://developers.cloudflare.com/containers/pricing/) when the workload requires a native process. Compare image size, startup delay, concurrency, storage, network and billed runtime against the actual workload.
- For [Cloudflare Agents](https://developers.cloudflare.com/agents/) verify the current SDK exports, bindings and persistence model. Exercise reconnects, interrupted streams, duplicate requests and isolated tenant state before release.

## Workers Builds

Choose one authorized deployment path. Check [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) branch triggers before a direct deployment. Avoid publishing the same revision twice. Leave GitHub Actions disabled by default. Reserve [manual dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) for explicit one-off commands.

## Pricing Defaults

- Confirm approved prices and currency before displaying a SaaS offer. A planning assumption cannot establish a production price.
- Use the [donation guide](06-build-and-slice-loop/stripe-first-donations.md) for preset amounts, recurrence and explicit consent.
- Check the actual account agreement and [Stripe pricing](https://stripe.com/pricing). Model processing and Billing charges separately. Never promise a net amount from a universal fee estimate.

## Release and live verification

- For an authorized site, Worker or app release, build and test the candidate, commit and push, publish using the project command, purge the approved cache scope and verify the live revision. Coordinate reusable changes with the owning repositories.
- Verify the homepage, health endpoint, social image, favicon and touch icon against the release contract. If a step fails, record the last successful step and the actual running revision before retrying.
- **Canonical Brand Logo, Favicon, Apple Touch Icon & OG Registry**:
  - **`voice.build`**: `/logos/10-sovereign-voice-crown-signature-ideogram.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/voice-build.png`).
  - **`qubes.cloud`**: `/logos/10-sovereign-voice-crown-signature-ideogram.png` (`10-sovereign-qubes-crown-signature-ideogram.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/qubes-cloud.png`).
  - **`publish.engineer`**: `/logos/08-sacred-folio-lissajous.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/publish-engineer.png`).
  - **`post.vision`**: `/logos/06-chronos-timeline-horizon-ideogram.png` (`/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/post-vision.png`).
  - **`template.company`**: `/logos/05-titanium-company-foundry-ideogram.png` (`05-titanium-company-foundry-transparent.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/template-company.png`).
  - **`status.charity`**: `/logos/06-verifiable-altruism-spectrogram-ideogram.png` (`06-verifiable-altruism-spectrogram-transparent.png`, `/favicon.svg`, `/apple-touch-icon.png`, `home.megabyte.space` `/icons/status-charity.png`).
  - **`questionl.ink`**: `/logos/08-sacred-dialectic-lissajous-ideogram.png` (`08-sacred-dialectic-lissajous-transparent.png`, recolored to the website's `#060610` canvas, `#0B0B18` card, `#00E5FF` cyan, and `#7C3AED` violet OKLCH palette with zero pink/magenta; Question-Mark Equalizer Waveform icon from Edition 10 adapted to `#060610`/`#00E5FF`/`#7C3AED` with Lissajous orbital rings for `/favicon.svg`, `/apple-touch-icon.png`, `/android-chrome-192x192.png`, `/android-chrome-512x512.png`, `/icon-192.png`, `/icon-512.png`, and `home.megabyte.space` `/icons/question-link.png` — used ONLY for the app icon & favicon, while the navbar displays only the `QUESTIONL.INK` wordmark without the icon; and `1200x630` `/og.png` & `/featured-image.png` with `"Train repositories by answering questions"`).
  - **`radiant.website`**: `/logos/06-chromatic-raytrace-spectrogram-ideogram.png` (square horizontal-line gradient spectrogram `/favicon.svg` & `/apple-touch-icon.png`, and `home.megabyte.space` `/icons/radiant-website.png`).

Use the repository release command under the current release lease. Confirm the environment, candidate revision and rollback plan first. Check both HTTP status and API success for the authorized purge. Verify the deployed version, expected content type and actual response content at each required URL.

## Test

- Use the repository lockfile and scripts for strict type checking, lint, format, unit and [Playwright](https://playwright.dev/docs/test-projects) checks. Verify the configured base URL before running production smoke tests.
- Use isolated fixtures and approved synthetic tenants. Read the [Vitest configuration](https://vitest.dev/config/clearmocks) when repeat runs leak mock history. Clearing calls and resetting implementations are different operations.

## Secrets and Cloudflare credentials

Use project-approved secret references and client-native permission controls. Confirm the intended account, project, environment and scope without printing values. Keep production secrets out of client bundles, transcripts, test data and repository files. Follow the [Workers secrets guide](https://developers.cloudflare.com/workers/configuration/secrets/).

## Infrastructure

The following inventory describes historical deployment choices. Consult the current fleet profile for the target machine before operations.

- **Compute** — Proxmox + ZFS
- **Firewall** — OPNsense
- **Access** — CF Tunnels (tunnel-first, no SSH)
- **VPN** — WireGuard + Mullvad (dual VPN)
- **Mesh** — Headscale
- **Backup** — PBS → R2 + Wasabi

### CF footprint

Count resources by account, environment and kind using the approved inventory. Include pagination, timestamp and scope. Record unavailable counts as unknown.

### Crons

Read the active scheduler and timezone for each job. Distinguish the configured schedule from its last successful run. Keep new recurring agent work within the monitoring policy.

## Self-hosted inventory

Treat the service list as a routing aid. Verify current ownership and availability in the approved service inventory.

The historical naming pattern is `{service}.megabyte.space`. Check the registered route and access policy for each service.

### Key services

- **Coolify** — PaaS
- **Authentik** — SSO
- **Sentry** — errors
- **PostHog** — analytics
- **Listmonk** — email
- **n8n** — workflows
- **Firecrawl** — scraping
- **Browserless** — headless Chrome
- **Home Assistant** — smart home

Use the approved inventory and a permitted read-only health result to verify a service before relying on it.

## MCP Servers

Resolve the current tool surface from the active client's authorized configuration. Use the [MCP estate skill](mcp-estate-control-plane/SKILL.md) for service routing. A server name alone cannot establish transport, account access or permissions.

- Compare canonical service IDs, aliases, command or endpoint, scope, enabled state and effective tool permissions. Preserve native restrictions and local-only capabilities.
- Record registration, discovery and a permitted read-only outcome separately. A trusted workspace and user sign-in may be required. Keep incomplete checks visible.
- For Claude see [MCP configuration](https://code.claude.com/docs/en/mcp). For other hosts follow the [client guide](reference/multi-harness-portability.md).

## MCP Rate Limits

Upstream quotas remain in effect through a connector. Check current [Stripe](https://docs.stripe.com/rate-limits) account and endpoint limits, [GitHub](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) primary and secondary limits, and [Firecrawl](https://docs.firecrawl.dev/rate-limits) plan concurrency. For other providers inspect the active plan. Honor retry instructions, bound concurrency and confirm the outcome before retrying a write.

## Media Generation

### Tools

Choose an available, authorized production tool by asset type and usage rights. Check current [image generation capabilities](https://developers.openai.com/api/docs/guides/image-generation), [model retirements](https://developers.openai.com/api/docs/deprecations) and [Ideogram documentation](https://docs.ideogram.ai/) before selecting a provider. Keep internal CLI subscriptions and metered product usage separate.

### Targets

Use these as local starting budgets. Inspect visual quality, accessibility, decode cost and delivered bytes across target devices.

- **WebP photo** — 80%, <200KB
- **WebP illustration** — 90%, <150KB
- **PNG logo** — lossless, <50KB
- **SVG** — optimized, <10KB
- **MP4 hero** — CRF28, <2MB
- **OG** — 1200x630 PNG

## Analytics

Use shared telemetry adapters for server-side Sentry and Workers tracing. Confirm the selected PostHog project and consent settings. Add GA4 and GTM where the product requires them. Verify one representative event at the destination and check for duplicate collection.

## Key Integrations

Resolve shared packages from `config/theme-tools-skill-map.json`. Check actual exports in the pinned workspace. The brand `@theme.tools/ui` can correspond to the package `@theme-tools/ui`. Preserve the consuming project's import specifier and verify it with a build.

Treat search, browser automation, background workflows, feature flags and persistent memory as independent capabilities. Verify each selected integration with a bounded fixture.

## Breakpoints

Use these CSS viewport sizes for repeatable layout checks. Device labels are shorthand. Verify input capabilities, browser engines and real hardware separately.

```typescript
const BREAKPOINTS = [
  { name: 'iPhone SE', width: 375, height: 667 },
  { name: 'iPhone 14', width: 390, height: 844 },
  { name: 'iPad', width: 768, height: 1024 },
  { name: 'iPad Landscape', width: 1024, height: 768 },
  { name: 'Laptop', width: 1280, height: 720 },
  { name: 'Desktop', width: 1920, height: 1080 },
];
```

## Hono Worker Starter

```typescript
import { Hono } from 'hono';

const app = new Hono().get('/api/health', (c) =>
  c.json({ status: 'ok', timestamp: new Date().toISOString() }),
);

export type AppType = typeof app;
export default app;
```

This minimal route confirms process liveness. Record the deployed revision and dependency readiness separately before accepting a release.

## Hono Patterns

- Keep chained route types for [RPC](https://hono.dev/docs/guides/rpc) inference. Validate bindings and requests at the boundary. Set the response status explicitly on each error path.
- Centralize `app.onError` and `app.notFound`. Use [HTTP problem details](https://www.rfc-editor.org/rfc/rfc9457.html) with safe messages and correlation IDs.
- Use shared request policy and server-side Turnstile validation where required. Avoid relying on eventually consistent caches for exact enforcement.

## Security Headers (OWASP Top 10:2025)

### [OWASP Top 10](https://owasp.org/Top10/2025/)

- **A01** — Broken Access Control
- **A02** — Security Misconfiguration
- **A03** — Software Supply Chain Failures
- **A04** — Cryptographic Failures
- **A05** — Injection
- **A06** — Insecure Design
- **A07** — Authentication Failures
- **A08** — Software or Data Integrity Failures
- **A09** — Security Logging and Alerting Failures
- **A10** — Mishandling of Exceptional Conditions

### Response policy

- Serve HSTS on HTTPS. For the estate preload target, confirm HTTPS readiness across all affected subdomains, the approved duration and [preload requirements](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security) before opting in. Check the actual edge response.
- Set correct content types, `X-Content-Type-Options: nosniff` and an appropriate referrer policy. For pages that must never be embedded, use CSP `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
- Check cross-origin opener, embedder and resource policies against required popups, payment frames, fonts and media. Verify cross-origin isolation where required.
- Disable unused features with Permissions Policy. Exercise camera or microphone workflows on pages that require them. Test both allowed and denied cases.
- Remove avoidable software disclosures at the application layer. Inspect headers added by intermediaries separately. Retire obsolete Expect-CT and legacy XSS filtering settings.

### Agentic application review

Use the [OWASP agentic application framework](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/) when reviewing agents. Document which actions the agent may take, which inputs are untrusted, where human authorization is needed and how to recover from unintended changes.

## Content Security Policy

- Generate a fresh unpredictable nonce for every HTML response. Match the nonce in the response header and approved script tags. Ensure an edge cache cannot replay a nonce or mix HTML and headers from different renders.
- Use a [strict CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy) with `strict-dynamic`. Set `object-src 'none'` and restrict `base-uri`. Derive resource origins from actual integrations and review third-party scripts that can load other scripts.
- Exercise report-only mode before enforcement. Test Trusted Types with approved policies, validate reporting and check authentication, analytics, payments, embedded media and form submission after enforcement.

## Inngest v4 patterns

- Verify the [function signature and triggers](https://www.inngest.com/docs/reference/functions/create) in the installed SDK. Validate incoming event data and preserve stable function and step IDs.
- Test waiting, retry, timeout, fan-out and concurrency with a controlled event. Keep local development explicitly separate from production.
- Select [idempotency keys](https://www.inngest.com/docs/guides/handling-idempotency) for the operation. Event deduplication has a time window. Persist business outcomes independently and reconcile uncertain external writes before retrying.

## Patterns

- For Zod validation return a safe field-level summary. Apply server-side validation even when a browser widget has already validated the input.
- A completed payment form, redirect or client-side success message cannot establish payment settlement. Verify trusted provider state.

## Stripe Webhook Events

- Verify the signature over the original request bytes with the supported SDK. Handle invalid events before parsing domain fields or writing the receipt. Follow [Stripe webhook guidance](https://docs.stripe.com/webhooks).
- For Checkout use [payment status and asynchronous payment events](https://docs.stripe.com/checkout/fulfillment) to decide when to fulfill. Test delayed success, failure and repeated delivery.
- For subscriptions, reconcile the current object, invoice and entitlement state. An older or out-of-order event must not reverse a newer decision.

## Webhook Pattern

Use an atomic database constraint for delivery identity. [Workers KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) cannot provide an atomic check followed by a write. The following inbox records verified deliveries. Keep a separate unique business key for fulfillment because multiple events can refer to the same order.

```sql
CREATE TABLE stripe_inbox (
  account_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  object_id TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'processing', 'done', 'failed')),
  PRIMARY KEY (account_id, event_id)
);
```

1. Resolve the receiving account from the verified event and trusted configuration. Insert the event with `ON CONFLICT(account_id,event_id) DO NOTHING`.
2. Acknowledge after durable acceptance. Return a retriable failure if the durable write fails. Preserve existing pending work on duplicates.
3. Have a worker claim pending work atomically, retrieve verified provider state and apply the intended effect once per business key. Use a separate lease with expiry for interrupted claims.
4. Record completion only after confirming the effect. Monitor failed and stale work. Reconcile ambiguous outcomes before releasing the lease or retrying.

## SEO (Every Page)

- Give each indexable page a distinct [title](https://developers.google.com/search/docs/appearance/title-link), clear main heading, appropriate canonical URL and accurate [description](https://developers.google.com/search/docs/appearance/snippet). Treat lengths as editorial targets.
- Use relevant internal links and useful references. Write for the person searching. Avoid keyword quotas and unsupported visibility claims.
- Provide branded social previews. Use [structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) only for visible, supported content. A fixed schema count cannot prove eligibility.

## Quality Bar

- Run end-to-end journeys at the six project breakpoints. Check real submissions, empty and failure states, dead links, console errors and placeholder content.
- Target WCAG 2.2 AA, zero automated violations and manual keyboard and assistive technology review. Consult the [accessibility guide](07-quality-and-verification/accessibility-gate.md) for applicability.
- Local [Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) targets are performance ≥90 and accessibility, best practices and SEO ≥95 each. Retain lab and field evidence separately.
- Check the deployed CSP and Trusted Types behavior against supported browsers. Treat [local network permission](https://developer.chrome.com/blog/local-network-access) as a browser-specific user decision.
- Meet Yoast checks where applicable. Review readability for the target audience and measure delivered image sizes.

## Runtime and identity compatibility

- Pin the chosen Node or Bun version. Exercise database, storage and network clients in the deployed runtime before relying on runtime-specific features.
- Use Better Auth for new projects. For a retained Clerk integration, inventory the installed SDK, affected flows and tenant assumptions. Verify current migration instructions before changing API versions. Keep service authentication separate from interactive sign-in.

## Stripe releases, metering and entitlements

- Record the SDK, API version and webhook endpoint version. Test changes against stored fixtures and the documented [upgrade procedure](https://docs.stripe.com/upgrades).
- For [metered billing](https://docs.stripe.com/billing/subscriptions/metered-billing), confirm customer mapping, units, event time and deduplication. Reconcile delayed events against billed usage before closing a period.
- Enforce access decisions server-side. Reconcile current entitlements after subscription changes. Keep application traffic controls separate from Stripe API quotas.

## Playwright (v1.63+ project target)

- Use [projects](https://playwright.dev/docs/test-projects) for the six viewports and supported browser engines. Viewport presets alone do not emulate physical devices.
- Prefer accessible locators and retrying assertions. Isolate test data, verify the base URL and retain traces for failures. Test keyboard and focus behavior alongside automated accessibility checks.
- Check the installed version before relying on agents, MCP tools or Stagehand. Inspect a real run to confirm browser control, navigation and action results. Keep the expected user-visible outcome independent from the automation tool.

## Project instruction discovery

Matching files prove only that the text agrees. Each client assembles context separately.
Record the client version, working directory and loaded paths. Keep sign-in status and instruction loading as separate checks.

- [Claude Code](https://code.claude.com/docs/en/memory) — inspect `CLAUDE.md`, local overrides and imports with `/memory`.
- [Codex](https://developers.openai.com/codex/guides/agents-md/) — check `AGENTS.override.md` before `AGENTS.md` at each level. Check `project_doc_max_bytes` if guidance is missing.
- [Gemini CLI](https://geminicli.com/docs/cli/gemini-md/) — inspect the combined `GEMINI.md` context locally with `/memory show`. Check the installed CLI's memory commands before refreshing after edits.
- [Antigravity CLI](https://antigravity.google/docs/rules/) — check `AGENTS.md`, `GEMINI.md` and `.agents/rules/` from the `agy` launch directory up to the repository root.
- [OpenCode](https://opencode.ai/docs/rules/) — inspect `AGENTS.md` first. Check the same-directory `CLAUDE.md` fallback when Claude compatibility is enabled.

In a disposable workspace, use a distinct harmless instruction per scope and check the result in a fresh session.
Report an unobserved scope as unverified. Avoid sharing memory dumps.

## Claude Code — Skills

- Check [native skill discovery](https://code.claude.com/docs/en/skills) in the current workspace. Compare managed, user, project and plugin names. Use the plugin namespace where required.
- Put concrete triggers and the expected outcome in the description. Keep long examples in referenced files. Confirm the selected path after edits and after context compaction.
- `disable-model-invocation: true` reserves invocation for the user. `user-invocable: false` hides a skill from the command menu while leaving it available to the model.
- Review dynamic shell substitutions before enabling a skill. They can run during prompt preparation. Use the active client's own rule syntax, including [paths in Claude rules](https://code.claude.com/docs/en/memory).
- For other clients see [skill discovery and portability](reference/multi-harness-portability.md). Verify that a representative prompt selects the intended skill and that its relative resources resolve.

## Claude Code — Hooks

### Basics

- Inspect the installed build and [hook reference](https://code.claude.com/docs/en/hooks) for supported event and handler combinations. A declared hook requires an observed event before it counts as enforced.
- For command hooks, exit 0 indicates successful execution. Exit 2 has event-specific blocking or feedback semantics. Treat unexpected failures as diagnostics and check the actual outcome.
- Keep stdout valid for the selected response format. Put diagnostics on stderr. Read a hook's environment file only when the event supplies it and the file is trusted.

### Events

- Use session events for initialization and cleanup. Use prompt submission for request preparation. Preserve the original request when enriching context.
- Distinguish checks before tool execution, results after execution and failures. A post-execution notice cannot undo a completed side effect.
- Bound completion hooks and test their stop conditions. Verify both a rejected action and a permitted action in a disposable fixture.

### Extras

- Limit matchers to the intended tools. Keep network and MCP handlers within existing approval boundaries.
- Async handlers cannot hold a synchronous decision open. Verify the installed build's `asyncRewake` behavior before depending on a later notification.
- Provide equivalent explicit checks on hosts that lack the relevant lifecycle event.

## Claude Code — Settings Precedence

### Precedence

For most overlapping settings, check managed policy, explicit command-line flags, project-local settings, shared project settings, then user settings. Consult [settings and precedence](https://code.claude.com/docs/en/settings) for exceptions and merged values.

### Verification

- Inspect active settings and their sources in the installed CLI. Distinguish `.claude/settings.local.json`, `.claude/settings.json` and `~/.claude/settings.json`.
- Preserve managed restrictions and denials when reconciling scopes. Match effective permissions for the actual project, agent and tool.
- Check model, effort, sandbox, attribution and worktree options against the deployed release. Preserve explicit project exceptions and native defaults.

## Claude Code — Memory

- Use [project and user memory](https://code.claude.com/docs/en/memory) for concise guidance. Keep durable repository requirements versioned and scope nested rules to relevant paths.
- Auto memory is separate from project instructions. Keep its index small and put additional detail in topic files. Inspect the active memory sources after compaction or a workspace change.
- Never store secrets in memory. Confirm which context a plugin receives by testing it separately from an open checkout.

## Claude Code — Agents

### Locations and invocation

- Inspect the active [subagent catalog](https://code.claude.com/docs/en/sub-agents) for managed, CLI, project, user and plugin profiles. Resolve name conflicts before delegating.
- Inspect `agents/` for this library's profiles. Several filenames are aliases. Verify the declared name and effective tools instead of counting paths as distinct roles.
- Assign each change to one owner. Use a separate worktree for independent changes when appropriate. Preserve unpublished work during cleanup.

### Model and frontmatter

- Select the model using the active client's supported fields and provider policy. Confirm the observed model and fallback in the run record.
- A plugin subagent can ignore `hooks`, `mcpServers` and `permissionMode`. Enforce permission restrictions through supported host settings and verify the resulting tool list.
- Verify preloaded skills by exact name and scope. Test direct invocation separately from delegation.

### Built-ins and teams

- Use read-only exploration or planning roles for evidence gathering. Review the available tool set before assigning an implementation task.
- [Agent teams](https://code.claude.com/docs/en/agent-teams) have separate coordination and cleanup requirements. Check feature availability and give each owner a bounded deliverable.
- Scope persistent agent memory deliberately. Track active workers and their temporary resources until handoff or verified cleanup.

## Claude Code — Slash Commands

- Start with `/help` and the installed [commands reference](https://code.claude.com/docs/en/commands). Check `/status`, `/permissions`, `/memory`, `/agents` and `/mcp` where available.
- Separate built-in commands from installed skills, repository commands and plugin namespaces. Confirm availability before including a command in a procedure.
- Check what diagnostics or exports contain before sharing them. Confirm the destination and authorization before starting remote review, recurring work or a new session.

## Claude Code — Plugins

### Structure and verification

- Keep `.claude-plugin/plugin.json` and marketplace metadata separate from the plugin-root component directories. Resolve declared paths relative to the plugin root.
- Validate both manifests using the [portability guide](reference/multi-harness-portability.md). Check warnings as well as exit status. Plugin-root `CLAUDE.md` does not load as project context on install.
- Use the [plugin manifest reference](https://code.claude.com/docs/en/plugins-reference) to verify custom paths, defaults and version-specific behavior. Check the installed catalog after updates.
- Review hooks, monitors, tools and included executables before enabling them. Preserve marketplace restrictions and pin the intended release.

## Claude Code — Environment

Check the [environment variable reference](https://code.claude.com/docs/en/env-vars) for the installed version. Verify model effort, context management, memory and team support using resolved settings. Record names and effective behavior only. Use the subscription wrapper for internal CLI work.

## Claude Agent SDK

- For embedded agent execution select the [Python](https://platform.claude.com/docs/en/agent-sdk/python) or [TypeScript](https://platform.claude.com/docs/en/agent-sdk/typescript) SDK deliberately. Verify options against the installed package.
- Configure working directory, setting sources, permission callbacks and tool availability explicitly. Test progress, cancellation and final outcomes on controlled tasks.
- [Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) uses hosted environments and sessions. Treat its endpoints, persistence and access controls as a separate integration. Do not infer hosted capabilities from a local SDK install.

## MCP Streamable HTTP

- Check [transport support](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) for the negotiated protocol version. Local subprocess servers can use stdio. Remote servers commonly use Streamable HTTP.
- Keep protocol output separate from process diagnostics. Verify the exact configured endpoint and supported JSON or event-stream responses. Resumption is optional.
- Verify initialization and [tool discovery](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) before a permitted read-only smoke test. Record unavailable transport, missing trust, pending account authorization, policy denial and tool errors separately.

## Prompt Cache Optimization

### Stable prefixes

Keep shared tools and instructions stable where the client permits. Append request-specific context after reusable content. Preserve evidence freshness and permission boundaries. Provider-specific ordering of rules and memory must be observed in the actual adapter.

### Measurement

- Compare repeated, equivalent workloads using observed cache writes, reads, input usage and latency. Report the model, request shape, measurement window and sample count.
- Consult [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) for current model minimums, TTL choices and billing terms. Distinguish subscription CLI usage from metered product API usage.
- Report unavailable usage as unknown. A smaller input alone cannot establish a cache hit, a billed saving or a latency improvement.

## Domain Due Diligence

Confirm the product, role, location, data categories and applicable dates before stating a compliance obligation. Use these sources to determine which specialist review is needed.

- Payments and donations — identify the payment flow and applicable [PCI documents](https://www.pcisecuritystandards.org/document_library/). Verify charitable claims and [acknowledgment requirements](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments) for the actual organization.
- Health and education — determine [HIPAA entity status](https://www.hhs.gov/hipaa/for-professionals/covered-entities/index.html), [FERPA applicability](https://studentprivacy.ed.gov/ferpa) and [COPPA scope](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) separately.
- Privacy — map processing, retention, rights requests and opt-outs against the applicable [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) and [California privacy rules](https://oag.ca.gov/privacy/ccpa).
- EU products — check product classification, operator role, exemptions and phased dates under the [AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) and [Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act).

## Emergency

- Identify affected users, the active release, the last verified version and recent changes. Preserve the timeline and confirm rollback authority.
- Check binding and data compatibility before a [Worker rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/). Verify the actual serving version and affected journey afterward.
- For suspected data loss, protect recent writes and verify the database, available [D1 recovery window](https://developers.cloudflare.com/d1/reference/time-travel/) and recovery point. Require explicit restore authorization before modifying production data.
- For exposed secrets notify the responsible owner and follow the approved incident process. Keep values out of reports.
- Inspect the exact run and its owner before cancellation. Use the authorized [cache purge](https://developers.cloudflare.com/cache/how-to/purge-cache/) scope and verify the returned bytes.

## Common Failures

- Missing binding or table — compare deployed environment, bindings and migration history. Verify the target before applying any migration.
- Turnstile — check [server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) and user-visible retry behavior. Preserve the validation requirement.
- CSP — identify the blocked resource and its necessity before changing policy. Keep unapproved resources blocked.
- Flaky browser flow — use [Playwright actionability](https://playwright.dev/docs/actionability) and retrying assertions tied to the actual user outcome.
- Hono RPC inference — preserve the route type across [handler registration and the client](https://hono.dev/docs/guides/rpc). Type-check the consuming entry point.
- Worker CPU or memory limits — profile the expensive step, reduce the work and stream large responses. [waitUntil](https://developers.cloudflare.com/workers/runtime-apis/context/) extends the lifetime of background work without granting extra CPU. Use a queue when durable processing is required.

## Linting

- **TypeScript / JS** — Run the pinned oxlint, ESLint flat config, typescript-eslint and Prettier checks. Confirm the selected rules support the installed compiler and whether they require type information.
- **Python** — Ruff + mypy
- **Bash** — ShellCheck + shfmt
- **YAML** — yamllint
- **Docker** — hadolint
- **GitHub Actions** — actionlint
- **Plus** — trailing-whitespace, end-of-file-fixer, detect-secrets, check-merge-conflict
- **CI** — `npx eslint . --max-warnings=0 && npx prettier --check .`

## Git Convention

Follow the repository's active commit hook. The shared [commitlint profile](templates/lint-stack/commitlint.config.cjs) expects an emoji or shortcode followed by a conventional header. Keep the complete header within 100 characters. For example, `🐛 fix(router): resolve packaged agent aliases`.

### Types

- `feat`
- `fix`
- `refactor`
- `test`
- `docs`
- `style`
- `perf`
- `ci`
- `chore`

## Paperclip (`swarml.ink`) Governance, Sub-Tasks, Reviewers/Approvers/Monitor/Watchdog, Graph Relations & Decisions

Check the deployed Paperclip API and project permissions before changing an issue. The field names below describe this workspace. Use supported operations and verify the saved relationships. No direct database writes.

- **Product ownership** — Put all potentially reusable application code in `heymegabyte/theme.tools`. Name its package, the product that will use it and a second consumer to check. Explain any local-only exception in the issue and OpenSpec.
- **CEO review** — Connect each company mission to distinct customer outcomes. Revisit the original brief, inspect the product on mobile and desktop, verify business facts and compare a useful new idea with finishing the current journey. Require evidence from the running product.
- See [Paperclip instruction rollout and rollback](reference/fleet-sync.md) for existing roles and new templates.
- **Subtasks** — Link child issues to their parent. Give each a single owner, scope, acceptance criteria and evidence.
- **Graph Relations (`Parent`, `Blocking`, `Blocked by`)**: Always wire `parent_id` (**Parent**) and `issue_relations` (`type = 'blocks'`, configured via `blockedByIssueIds` on the dependent issue, which surfaces both **Blocking** and **Blocked by** in Paperclip) whenever tasks have prerequisite ordering so Paperclip auto-wakes downstream issues (`issue_blockers_resolved`) when blockers reach `done` and wakes parents (`issue_children_completed`) when all sub-tasks finish.
- **Reviewers, Approvers, Monitor & Watchdog Fields**:
  - **Reviewers** (`execution_policy.stages` stage `type: "review"` + `review_policy: "not_creator"`): Populate specialist reviewers (`QA-Verification`, `AppSec`, `A11y-Auditor`) on every active issue.
  - **Approvers** (`execution_policy.stages` stage `type: "approval"`): Populate release/architecture approvers (`Architect`, `Release-Manager`, `CEO`) on every active issue.
  - **Monitor** (`execution_policy.monitor` + `monitor_next_check_at`, `monitor_notes`, `monitor_scheduled_by: "assignee"`): Schedule an active monitor on every `in_progress` / `in_review` agent-owned issue so `tickDueIssueMonitors` automatically wakes the assignee (`issue_monitor_due`).
  - **Watchdog** (`issue_watchdogs` table: `watchdog_agent_id`, `instructions`, `status: "active"`): Attach an active watchdog (`SRE` or `Swarm-Dispatcher`) to every open issue to detect stalled runs and enforce trunk-based `main` convergence.
- **Decisions (`/MEG/decisions`) — Strictly User Clarification Questions, Recommendations & Scope Expansions**:
  - Paperclip **Decisions** (`/MEG/decisions`, backed by `issue_thread_interactions` with `kind = 'ask_user_questions'` and `decision_queues` / `decision_retention`) are **strictly used to ask the user genuine questions to clarify instructions or provide high-leverage recommendations and scope expansions** (with a `(Recommended)` option and custom free-text support).
  - Never use Decisions for non-question status updates, bureaucratic role handoffs, PR merge requests, or routine internal agent coordination (`trg_paperclip_decisions_questions_only` and `trg_paperclip_sync_interaction_decision_retention` automatically archive non-question items).
- **Delivery** — Follow [main branch policy](rules/main-only-branch.md). Push verified work to main under the repository's authority. A pull request needs a distinct source branch. Use one when the project requires review, check the merge result and preserve unrelated work.
- For deployments, record the released revision and live evidence before closing the issue. Keep issue updates within the user's communication permissions.
