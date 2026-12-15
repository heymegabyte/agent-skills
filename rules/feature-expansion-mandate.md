---
name: feature-expansion-mandate
description: Every product/app/site goes FAR beyond the literal prompt — automatically SCAFFOLD every generally-recommendable feature (not just prompt-named screens) as a gorgeous prototype, then gate only CODING on approval. Products must become full-featured, secure, backwards-compatible, Enterprise-grade AI suites that make AI easier/smarter/safer/faster/more profitable. Use on any app/dashboard/SaaS/website build, feature planning, "what else", scaffolding, or roadmap.
priority: 3
pack: "core"
triggers:
  - "expand the product feature set"
  - "identify missing product features"
---

# Feature Expansion Mandate

The prompt is the FLOOR, never the ceiling. Every product is EXPECTED to be carried far past the literal
ask by AUTOMATICALLY implementing the AI-recommended features / upgrades / enhancements / improvements
across EVERY category the product belongs to — until it is a full-featured, secure, backwards-compatible,
**Enterprise-grade AI software suite**. The requirements must be met; then the product must go much further.
(Brian directive, browse.tools 2026-10-30.) This is the operational expansion contract; pair it with `[[context-hydration]]` and `[[improvement-audit]]`.

+ [[first-time-excellence]] + [[improvement-audit]] + [[predictive-completeness]].

## The core correction — any idea the AI thinks is recommendable MUST be implemented

+ **Core Mandate (Brian 2026-11-04):** **Any of the ideas that the AI thinks are recommendable should be implemented.** Never present recommendable AI feature or improvement ideas as a passive Rec list and ask "which should I build?", and never cap implementation at a subset.
+ **Implement every recommendable idea in the same turn**:
  + For **workstations, servers, CLI tooling, and infrastructure**: implement every recommendable item end-to-end in the same turn (using Eager-Minimum + Lazy-Everywhere shims via `cnf-build-shims` for optional CLIs so zero bloat is added) and sync reusable configs to `heymegabyte/install.doctor`.
  + For **applications, SaaS dashboards, and websites**: implement every recommendable feature end-to-end (behind feature flags per [[feature-flags]] when experimental), automatically audit and complete any missing foundational surfaces (such as a multi-tab **Settings** experience or `@theme.tools/*` bindings), and expand extensible surfaces into **full plugin catalogs implemented in massive parallel by default**.
  + Cycle the **Architect** (`agents/architect.md`) through all 10 categorical dimensions (`C01`–`C10`), saturating each category with heavy web research and competitor analysis, convene a right-sized collaborative SCRUM deliberation quorum (`bin/scrum-deliberation-quorum.ts`) with only the required specialist agents across `claude`, `codex`, and `gemini`, author the parallel OpenSpec DAG, and offload all throughput-safe volume to parallel `opencode` (DeepSeek) swarms (approved host adapters for `bin/evidence-gated-orchestrator.ts`) through 100% unit coverage, parallel Cloudflare Browser Run (`@cloudflare/playwright`) E2E verification, and production Cloudflare deployment on `main`.
+ **What is excluded**: ONLY ideas that are not genuinely recommendable, items on the explicit negative blocklist (`Superset`, `onlykey`, `fido2`, `Biome`, `Resend`, isolated XFCE desktop replacements), or genuinely destructive/irreversible actions (`approval-required` tier in `autonomous-engineering.md`).

## Always expand to every "generally recommendable" feature

+ On EVERY build + FREQUENTLY mid-build, re-analyze context and make architecture decisions that EXPAND the
  surface to include every feature a discerning user/operator of this product CLASS would expect — plus the
  differentiators that set it apart. Meeting the spec is table stakes.
+ **AI-everywhere (`[[ai-agent-supervisor]]` + `[[ai-seniority]]`):** incorporate AI ANY time it abstracts
  unnecessary complexity away from the user — a step removed, a config inferred, a decision made for them,
  a blank field filled, a natural-language path over a form. An AI affordance that simplifies is default-scaffolded.
+ **Enterprise-grade baseline is assumed:** auth + RBAC + SSO/SAML + audit log + data export/portability +
  API + SDK + CLI + MCP + webhooks + observability/analytics + feature-flag admin + notifications + onboarding +
  status/trust page + backups/retention + rate-limits + secrets-as-references. Secure, backwards-compatible
  ([[backwards-compatibility-removal-cadence]]), and instrumented for profitability (usage/billing/cost controls).
+ **Powerful/risky AI features ship as enable/disable flags** defaulted OFF/experimental ([[feature-flags]]);
  the user promotes via admin. (browse.tools auto-heal / ask-your-data / smart-routing / agent-memory = toggles.)

## The shared, GROWING baseline catalog (so every product inherits + compounds)

+ The canonical "generally-recommendable feature set" lives in the `saas-feature-completeness` skill — the
  growing catalog EVERY product auto-inherits and every build EXPANDS. A new baseline-worthy feature built
  for one product flows BACK there ([[prompt-as-training-signal]] §5) so all future products get it for free.
+ This is what makes the estate's apps "step apart from the rest": a compounding, shared, enterprise-grade
  feature floor + per-product differentiators, not one-off builds.

## Reference incident (browse.tools, 2026-10-30)

Offered Brian a "top 15 features" Rec list and asked which to implement. Brian: all 15 were brilliant and
should have been SCAFFOLDED automatically (and ~the next 45) before asking — the few he skipped still have
value to end-users; the AI must go far past the prompt by default. Lesson = this rule: auto-scaffold the
full recommendable set, gate only the coding, and treat enterprise-grade AI-suite completeness as the floor.

## Cross-links

[[context-hydration]] · [[improvement-audit]] (generate+rank the set) · [[first-time-excellence]] ·
[[predictive-completeness]] · [[extra-mile]] · [[auto-integrate-recs]] (the code-ship filter) ·
[[ui-first-mock-data]] (complete approved UI states before or alongside backend wiring) · [[theme-tools-canonical-components]] (Figma/shared-component authority) · [[feature-flags]] (toggles) ·
[[competitor-research]] (the floor to beat) · [[ai-agent-supervisor]] · [[ai-seniority]] (AI-everywhere) ·
[[backwards-compatibility-removal-cadence]] · `saas-feature-completeness` skill (the growing catalog) ·
[[album-release-press-and-promo]] (every release ships a 3000-word+ press piece + 15-idea promo playbook).
