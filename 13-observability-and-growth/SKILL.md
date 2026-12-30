---
name: "observability-and-growth"
description: "Use when instrumenting a product, measuring activation or diagnosing a conversion drop. Connects Workers tracing, Sentry, PostHog, feature flags, billing events and growth experiments."
metadata:
  version: "2.1.0"
  updated: "2026-12-14"
  effort: "high"
  model: "sonnet"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - activation-funnel.md
  - analytics-configuration.md
  - conversion-optimization.md
  - email-marketing-and-listmonk.md
  - feature-flags-and-experiments.md
  - mcp-server-registry.md
  - sentry-alert-rules.md
  - square-payments.md
  - stripe-billing.md
  - user-feedback-collection.md
  - workers-tracing-otlp.md
priority: 2
pack: "backend"
stage: stable
triggers:
  - "posthog"
  - "sentry"
  - "analytics"
  - "stripe"
  - "growth"
paths:
  - "concern:observability"
---

# 13 — Observability and Growth

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2200 -->

Choose the business outcome, event owner, allowed fields, retention and denominator before instrumenting a journey.

## Healthchecks for scheduled work

- Prefer the CLI and [Management API](https://healthchecks.io/docs/api/) for routine inventory. Use Browser MCP for authorized setup and missing access.
- Pin `https://health.megabyte.space/api/v3/checks/` and reject redirects. Resolve `HEALTHCHECKS_API_KEY_READONLY` in memory from the consuming Infisical project and environment.
- Scope write keys to verified management workloads. Give ping-only jobs their own check URL. Verify the project, slug, expected schedule and next real ping.
- Preserve existing keys when masked or unresolved. Never log credentials, ping URLs, response bodies or job output containing secrets.

## Instrumentation tiers

Per `_kernel/standards.md#integrations`:

- **Worker baseline** — Sentry `@sentry/cloudflare` v11 + PostHog + Workers Tracing, routed through `@theme.tools/telemetry`
- **Acquisition/marketing capability** — add consent-aware GA4/GTM and Axiom when the product requires them
- **AI/agent capability** — add Langfuse with a 2500ms fail-open boundary and AI Gateway as applicable

## PostHog (Tier 1 cornerstone)

- Apply consent choices before optional capture. Memory-only persistence still permits transmission. Test denied, granted and withdrawn states.
- Start with explicit events like `signup:complete` and `editor:save`. Review autocapture and replay separately. Exclude sensitive fields.
- Confirm one event per successful action across initial loads, SPA navigation and retries. Check the destination for duplicates.

## Sentry (Worker baseline)

- Verify the installed Worker SDK and `withSentry` integration. Use a server-side project per application, bounded sampling and `sendDefaultPii: false`.
- Scrub breadcrumbs and exception data. Tag route templates and the release. Verify a controlled error reaches the expected project without raw identifiers.

## Workers Tracing / capability-driven GA4 + GTM / AI Gateway

- Check [trace eligibility](workers-tracing-otlp.md) before enabling capture. On eligible Workers merge the following into `wrangler.jsonc` and configure sampling and destinations separately.

```json
{ "observability": { "traces": { "enabled": true } } }
```

- Confirm a synthetic trace at the destination. Leave sensitive routes uninstrumented where fields cannot be safely excluded.
- For approved GA4/GTM use default-denied consent settings before tags and update them on user choice. Verify reporting and suppression in both states.
- Select a gateway explicitly for approved product inference, for example through the Workers AI `gateway.id` option. Local subscription CLIs stay direct.

## Stripe + Link (accept-money default, ALL flows — per `rules/payments.md`)

- Offer Link on eligible flows. Keep the same idempotency key across retries of one logical write. Use a new key for a different operation.
- Verify `Stripe-Signature` against the raw body with the endpoint's SDK. Persist the verified event durably before acknowledgement.
- Deduplicate by account and event ID. Retry unfinished work, tolerate reordered events and reconcile the provider state before granting access.

## Square (on-request rail ONLY — per `rules/payments.md`)

- Use only when explicitly requested. Verify `x-square-hmacsha256-signature` with the SDK, exact notification URL and raw body. Deduplicate deliveries by event ID.
- Reuse the original `idempotency_key` for an unchanged payment retry. Check method availability and actual account fees before quoting.

## Listmonk (newsletter — self-hosted on Coolify)

- Use Amazon SES for transactional email and Listmonk for bulk campaigns. Check the configured relay and sender in the target environment.
- Verify opt-in, unsubscribe and suppression with an approved test list before any authorized campaign.

## PLG 7-Layer Framework

1. **Discovery** — SEO + AI search + word-of-mouth + paid
2. **Sign-up** — offer interactive sign-in through the project auth provider. Track first successful sign-in separately from account creation.
3. **Activation** — first-value-in-X-min metric (aha moment per `rules/feature-flags.md` instrumentation)
4. **Engagement** — DAU/MAU ratio, session depth
5. **Retention** — D1/D7/D30 cohort
6. **Revenue** — upgrade trigger, expansion
7. **Referral** — viral coefficient, two-sided rewards

## Programmatic SEO (5 page types)

- `/integrations/{tool}` · `/compare/{a}-vs-{b}` · `/for/{audience}` · `/templates/{type}` · `/{city}-{service}`
- Use Skill 23's editorial target of 1,500–2,000 useful words per page. Consolidate interchangeable pages. Reject doorway collections and invented local claims.

## GEO / AI search

- Follow Skill 09. Compare referrals, citations and completed tasks separately. Record the query, provider, measurement period and evidence limits.

## Local-business conversions + CRO

- Track intent with `phone_click`, `direction_click`, `booking_click`, `chat_click` and `review_click`. Distinguish `form_submit` from a stored lead or confirmed booking.
- Define exposure, control, primary outcome and guardrails before launch. Compare cohorts over the same window. Report sample size and uncertainty.

## Incident auto-remediation

- Verify the alert source, severity and affected release. Assign an incident owner and record mitigation, recovery criteria and rollback.
- Test proposed fixes against a reproducer. Apply the authorized release process and confirm recovery from actual service outcomes.

## See submodules

Use the frontmatter references by concern. Follow current consent, provider and payment policies over legacy examples.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Assign independent instrumentation and billing changes concurrently within the selected capabilities. Verify ownership of shared event names.

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
