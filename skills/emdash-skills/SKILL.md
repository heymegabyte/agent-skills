---
name: emdash-skills
description: "Use when selecting installed Emdash lifecycle skills, delivery categories, specialist workflows or agent profiles for a project task."
---

<!-- budget: ~2000 -->

# Emdash Skills — Master Fleet Capability Catalog

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Read `CONVENTIONS.md` and `_router.md` from the active installation or source checkout. Select the smallest matching skill and confirm its instructions are available.

## Stack Defaults

- **Edge & API**: Cloudflare Workers + Hono (inline handlers for RPC type inference) + Zod validation
- **Frontend**: React 19 + Vite + `@theme.tools/ui` (sites and apps), Dark-first (`#060610` bg, `#00E5FF` accent)
- **Data**: Cloudflare D1 or PostgreSQL with Drizzle ORM. Check the target database and supported dialect before generating migrations.
- **Runtime & Scripting**: Use strict TypeScript. Node 24 strips erasable types without type checking. Run the project type check separately.
- **Fleet Routing (`cr`)**: Verify installed providers with `rules/agent-provider-policy.md`. Distinguish Antigravity (`agy`) from Gemini CLI (`gemini`).

## Skill routing

For multi-client execution use [Swarmlink](../swarmlink/SKILL.md) to select the host, tool and responsible owner. Follow the links below or load the same slug from `~/.agents/skills/<slug>/SKILL.md`. In a source checkout, resolve each alias before reading bundled resources.

1. [operating-system](../../01-operating-system/SKILL.md) — Fleet execution model, Auftragstaktik, verification gates
2. [goal-and-brief](../../02-goal-and-brief/SKILL.md) — OpenSpec brief decomposition, RICE scoring, acceptance criteria
3. [preference-and-memory](../../04-preference-and-memory/SKILL.md) — Persistent memory, conventions, triad extraction
4. [architecture-and-stack](../../05-architecture-and-stack/SKILL.md) — Repository boundaries, Hono/Worker contracts, ADRs
5. [experience-and-design-system](../../10-experience-and-design-system/SKILL.md) — 16-state UI matrix, OKLCH tokens, WCAG 2.2 AA
6. [motion-and-interaction-system](../../11-motion-and-interaction-system/SKILL.md) — `0.333s` spring motion physics, micro-interactions
7. [app-foundation](../../21-app-foundation/SKILL.md) — Auth, tenancy, session security, layout shell
8. [functional](../../24-functional/SKILL.md) — End-to-end vertical feature implementation
9. [brand-and-content-system](../../09-brand-and-content-system/SKILL.md) — Editorial voice, typography, brand system
10. [media-orchestration](../../12-media-orchestration/SKILL.md) — Programmatic video, delivery-specific resolution and audio targets
11. [quality-and-verification](../../07-quality-and-verification/SKILL.md) — Verification gates and Playwright viewport projects
12. [observability-and-growth](../../13-observability-and-growth/SKILL.md) — PostHog, Sentry, Langfuse (`2500ms` fail-open), FinOps
13. [platform-delivery](../../26-platform-delivery/SKILL.md) — Cloudflare Workers deploy, CDN cache purge, zero-downtime rollout
14. [cf-integrations-reference](../../28-cf-integrations-reference/SKILL.md) — Cloudflare D1, R2, KV, Queues, Zero Trust Access
15. [site-generation](../../15-site-generation/SKILL.md) — Multi-site generation and `@theme.tools/*` thin-shell composition
16. [independent-idea-engine](../../14-independent-idea-engine/SKILL.md) — Recursive multi-round improvement and convergence loops
17. [build-and-slice-loop](../../06-build-and-slice-loop/SKILL.md) — Iterative micro-task build & slice convergence
18. [tdd-and-verification](../tdd-and-verification/SKILL.md) — Failing test first, deterministic unit/integration/E2E suites
19. [deploy-and-runtime-verification](../../08-deploy-and-runtime-verification/SKILL.md) — Live production HTTP/DOM/SQL proof of life
20. [visual-experience](../../22-visual-experience/SKILL.md) — Visual regression, layout geometry, responsive polish
21. [quality-performance](../../25-quality-performance/SKILL.md) — Measured response budgets, Core Web Vitals, bundle optimization
22. [trust-compliance](../../27-trust-compliance/SKILL.md) — AppSec, STRIDE threat modeling, secret hygiene, CSP/egress guards
23. [content-seo](../../23-content-seo/SKILL.md) — Technical SEO, Schema.org JSON-LD, GEO, `llms.txt`
24. [Release notes and changelogs](../../08-deploy-and-runtime-verification/changelog-and-releases.md)
25. [blog-publishing](../blog-publishing/SKILL.md) — Evidence-led publishing and editorial checks (`@theme.tools/blog`)
26. [openclaw-integration](../../openclaw-integration/SKILL.md) — Serene 4-harness OpenClaw + Paperclip + `cr` integration
27. [tri-harness-deepseek-ollama-routing](../tri-harness-deepseek-ollama-routing/SKILL.md) — DeepSeek & Ollama quota offload
28. [autonomous-service-provisioning](../autonomous-service-provisioning/SKILL.md) — Idempotent vendor/service provisioning with an explicit autonomous-vs-approval boundary, secret hygiene, live verification, and cost caps
29. [cinematic-website-prime-directive](../../16-cinematic-website-prime-directive/SKILL.md) — Cinematic website direction and verification

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
