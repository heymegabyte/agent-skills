---
name: 'cf-integrations-reference'
description: "Use when looking up Cloudflare integrations, AI services, payments, telemetry or site generation. Maps provider capabilities to shared platform patterns and supporting references."
triggers:
  - 'cloudflare services'
  - 'integration'
  - 'media integration'
  - 'analytics integration'
  - 'site generation'
  - 'vectorize'
  - 'durable object'
priority: 2
pack: 'infra'
stage: stable
---

# CF Integrations Reference — the world-class edge stack

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2600 -->

Match each product requirement to a Cloudflare service or approved vendor, then verify its bindings and limits in the target environment.

## Cloudflare platform + data

- Data: **D1** (Sessions API + read replicas; dynamic sitemap from D1) · **R2** · **KV** (60s host/config cache) · **Hyperdrive** (accelerate Neon/Postgres when a CF primitive can't) · **Drizzle ORM** + migrations at the boundary.
- Compute + coordination: **Durable Objects** patterns — rate-limiter · WebSocket/realtime + presence · agent-DO; **Queues** for async delivery · **Browser Run/CDP** for headless jobs + production E2E · **@cloudflare/computer** (preview) for lightweight agent filesystem/shell/Git work. Heavy coding/desktop execution defaults to Daytona → Coolify MCP runner → GitHub runner on Ubuntu Desktop VM/Proxmox; do not default to Cloudflare Sandbox.
- API: **Hono** RPC-mode + **OpenAPI generation** from Hono. Zod at every boundary.
- Auth + tenancy: Better Auth (retain existing Clerk M2M JWTs) · Zero Trust Access · enterprise multi-tenancy · multi-tenant subdomain provisioning (`{slug}.projectsites.dev`).
- Verify product support and the target environment before provisioning. Use the approved scoped integration. Record resource IDs and validate effective bindings.

## AI / edge intelligence

- Agent capability fabric: official `cloudflare/skills` upstream + direct Cloudflare API Code Mode MCP (`https://mcp.cloudflare.com/mcp`) + MCP Server Portal for appropriate remote MCP fleets. Code Mode for large/variable catalogs; direct tools for small predictable calls. See `[[cloudflare-agent-fabric]]` + `[[ai-search-knowledge-fabric]]`.

- Use **Workers AI** and **AI Gateway** for approved product traffic. Keep internal subscription CLI calls separate. Use **Dynamic Routes** for versioned model policy (conditions, budgets/rate limits, rollout, timeouts/retries, fallbacks) on compatible product calls. AI Gateway cache is exact-request caching unless current docs say otherwise — do not claim semantic caching. BYOK secrets belong in Secrets Store. **AI Search** is the managed retrieval/indexing layer for the knowledge fabric; **Vectorize** remains the lower-level vector primitive where direct vector control is needed.
- Every app is AI-native (per app-foundation): generative / chat-as-UI / voice / multimodal where they add value.

## Media pipeline

- Generation: **Ideogram** (logo · hero · wordmark — tight banner, alpha) + GPT-Image; brand-hex registry per platform.
- Optimization: AVIF + WebP targets, compression pipeline, tiered image profiling, lightbox classifier. Never gray placeholder boxes — every media slot filled (media-slot manifest).
- OG: edge-rendered per-route 1200×630 (og-card / og-image pipeline).
- Rich: **NotebookLM** per-site podcast + infographics; technical diagramming (ASCII / Mermaid / SVG).

## Observability & growth

- Analytics: **PostHog** (server-side; PLG activation funnel; feature-flags + experiments/A-B) — cloud-hosted (never self-host). GA4 only when enterprise.
- Tracing / errors: **Workers Tracing** (OTLP) · **Sentry** alert rules (HTTP API).
- Growth: conversion-optimization patterns; in-app user-feedback widget.
- Bulk email: **Listmonk** (newsletters/campaigns) — the bulk rail (Amazon SES = transactional per app-foundation).
- **Cloudflare-Native 8-Provider Mail Compatibility & `@theme.tools/mail-*` Canonical Package Suite (`@theme.tools/mail-core`, `@theme.tools/mail-auth`, `@theme.tools/mail-adapters`, `@theme.tools/mail-cf`, `@theme.tools/mail-transport`, `@theme.tools/mail-deliverability`, `@theme.tools/mail-templates`, `@theme.tools/mail-ui`, `@theme.tools/mail-e2e`)**:
  - **Mail adapter verification for `mail.megabyte.space`** — treat the following as test targets. Claim compatibility only for operations exercised against a pinned adapter and matching upstream contract.
    1. **Listmonk** — check list membership, campaign lifecycle and suppression against the selected release.
    2. **Mailchimp Marketing** — check audience IDs, member upserts, opt-in state and segment membership.
    3. **SendGrid** — validate personalizations, sender identity, accepted responses and deferred or bounced deliveries.
    4. **Mailgun** — check the configured region, sending domain, multipart attachments and delivery events.
    5. **Amazon SES** — keep the version 1 Query and version 2 REST request formats separate. Verify suppression behavior independently.
    6. **Resend** — exercise identical retries and changed payloads under the same idempotency key. Verify the original message identity.
    7. **Postmark** — scope suppressions by server and message stream. Test standard, batch and template operations independently.
    8. **Postal and Mautic** — separate message submission from inbound events. Verify payload mapping with recorded fixtures and reject unknown event types.

  - **8-View Mail Admin Control Plane UI Standard (`@theme.tools/mail-ui`)**:
    1. **Overview & Bot-Aware Analytics**: Treat opens as estimates. Show provider, window, sample size and transport health. For Gmail spam rates warn at 0.1% and pause at or above 0.3% under local policy.
    2. **Visual + D1 SQL Segment Studio**: Interactive visual predicate builder and Listmonk SQL filter editor backed by a safe recursive-descent AST compiler (`subscribers.attribs->>'key'` → parameterized D1 SQLite `json_extract(s.attribs, ?) = ?`) with instant subscriber count preview.
    3. **Split-Screen Multi-Engine Campaign Composer**: Side-by-side editor and live responsive preview supporting MJML, React/JSX Email, Liquid, Handlebars, and Go/Listmonk (`{{ .Subscriber.* }}`) expressions with one-click live or `dry_run` campaign dispatch.
    4. **Template Foundry**: Versioned multi-engine template registry with dark/light viewport toggle, automatic plain-text synthesis, preheader inspection, and required-variable schema validation.
    5. **API Playground** — default to synthetic payloads and a recording transport. Check retry and conflict responses per adapter.
    6. **Delivery & MIME Inspector** — correlate provider message IDs with redacted event history. Restrict access to full message bodies.
    7. **Webhook Replay Studio** — use recorded events in isolated tests. Confirm repeated delivery cannot duplicate downstream work.
    8. **Deliverability auditor** — inspect alignment and one-click headers on authorized test mail.
  - **D1 chunking** — count every bound parameter including fixed ones. Under a 100-parameter cap, six fields per row allow 16 rows with at most four other parameters.
  - **Queues** — measure the entire serialized message against the 128 KB limit. For large bodies use an R2 reference, verify the object before acknowledging, and clean up only after all retries complete.
  - **RFC 8058** — set HTTPS `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Verify DKIM covers both headers and confirm repeat POSTs preserve suppression. See skill 27.

## Payments (route by model — see app-foundation)

- **Stripe DEFAULT + Link enabled** (accept/one-time/donations; check method eligibility and current account pricing) · **Stripe Billing** (recurring SaaS) · **Stripe Connect** (payouts) · **Square ONLY on prompt request**. Never roll your own cart/checkout/inventory (Medusa.js 2.x — MIT, active 2026 — headless when e-commerce).

## Site-generation pipeline

- Flow: research (Google Places / web) → build-prompts → homepage block library → media acquisition → **quality gates** (AI-vision + SEO audits) → source-fidelity loop.
- Coverage: org-type → standard page-set expansion; per-vertical domain features; pSEO templates; local SEO (Google Business Profile + citations).
- Owner UX: non-technical-owner onboarding (zero-code edits); small-business rebuild mode.
- Export/template: bolt-artifact XML envelope; template system = React 19 + Vite + @theme.tools/ui + Tailwind v4 per app-foundation.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Provision Cloudflare Workers, D1, KV, R2, Queues, Workflows, AI, and Browser Rendering (`[browser]` / `@cloudflare/playwright`) bindings in parallel worktrees with deterministic local port leasing.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **Evidence-Gated Autonomous Pipeline**: For material work, load `rules/evidence-gated-autonomous-orchestration.md`; complete evidence saturation, heterogeneous independent briefs and conference, architecture fixed point, assigned-architect OpenSpec freeze, executable swarms, integration, and adversarial verification without routine confirmation pauses.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. Then serialize the integrity boundary: commit only the exact tested tree, push that commit normally to `main`, promote through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
