# Emdash Skills — Agent Instructions

This repository contains 23 skill categories, 28 agents, and 149 reference docs for autonomous product building.

## Scoped shared-platform mandate (2026-10-31)

For OnePrompt.site/ProjectSites.dev, theme.tools/ui.theme.tools, desktop.management, Inbox.vision, pdf.kitchen and their shared infrastructure, load [rules/platform-shared-capabilities.md](rules/platform-shared-capabilities.md) before older stack defaults, then its relevant modules. The [platform pack](_packs/platform.yml) and [execution prompt](prompts/platform-convergence.md) require Bolt.diy, Cloudflare Agents, AG-UI, json-render, MCP Apps, Better Auth, AI Search instead of QMD, PlateJS, React Flow, Remotion, Infisical Agent Vault, shared connectors and automation. These scoped decisions supersede conflicting defaults below; preserve unrelated policies and migrate safely. Apply them during `/run-the-loop`, complete the real theme.tools UI before feature depth, and distinguish committed policy from verified product functionality and acknowledged consumer sync.

## Stack

CF Workers + Hono | React 19 + Vite + shadcn/ui (sites) / Angular 22 + Spartan UI (apps) | D1/Neon | Drizzle v1-rc | Clerk | Stripe + Link (default) · Square on request | Inngest | Amazon SES | Bun | Playwright v1.63+ | PostHog | Sentry

## Canonical UI-first implementation and Opportunistic `theme.tools` Upstream Extraction (HARD RULE)

For every UI, component, Storybook, theme, OnePrompt, or ProjectSites task, first read [rules/theme-tools-canonical-components.md](rules/theme-tools-canonical-components.md). Every visual component is sourced, edited, updated, managed, tested, and published through the source repository backing **ui.theme.tools**; **theme.tools** owns starting themes/tokens. **Opportunistic `theme.tools` Upstream Extraction Mandate (Thin-Shell Consumer Repositories)**: Always opportunistically upgrade `theme.tools` (`@theme.tools/*`) while working whenever any component, calculator, advisor, workflow, validator, hook, or library code can potentially be reused across sites or applications. Consumer repositories must contain primarily overall structure, routing, data bindings, and thin configuration adapters rather than standalone source implementations for reusable components and libraries. Consume pinned packages, not local forks or mutable hosted scripts. This supersedes older draftl.ink and per-app copied-component defaults. Build the complete responsive UI shell first with representative typed fixture data, real theme.tools components/templates/libraries, interaction states, accessibility, and browser-visible polish. Then implement features through test-driven vertical slices against that scaffold, iterating with browser and visual inspection until no material improvement remains. OnePrompt requires Cloudflare, PostHog, Sentry, GA4, GTM, Langfuse Cloud, and Promptfoo, with verified delivery rather than merely installed SDKs. Use manifest-first progressive previews and smallest-sufficient, authorized stack patches; keep generated previews isolated.

## Internal Agent Providers (HARD RULE)

Internal dev/research/agent-orchestration runs on **subscription CLIs** (`claude` + `codex`) for frontier judgment and **DeepSeek-via-OpenCode** (`bin/opencode-deepseek.sh`) for throughput — NEVER the `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` paid APIs to make a model research/plan/review/write code when a CLI can do it. Launch every internal CLI via `bin/with-subscription-cli.sh` (a child `claude` must not inherit `ANTHROPIC_API_KEY`; a child `codex` must not inherit `OPENAI_API_KEY` — either overrides the subscription and bills). Customer-facing OpenAI/Anthropic PRODUCT features are a separate, preserved, platform-billed axis. SSOT: `rules/agent-provider-policy.md`.

## Usage

### Mandatory autonomous orchestration order

For every material request, load and enforce [rules/evidence-gated-autonomous-orchestration.md](rules/evidence-gated-autonomous-orchestration.md). Saturate repository, shared-estate, primary-source, and competitor context; obtain independent Claude/Codex/Gemini briefs; converge architecture with controlled specialist entropy and risk-triggered additional architect review; freeze complete OpenSpec contracts; then execute and verify dependency-safe heterogeneous swarms. Static roster text, query lists, generic DAGs, and printed launcher commands are not execution.

Do not ask for routine confirmation on reversible work already authorized by the requested outcome. Continue autonomously across OpenSpec and implementation phases. Pause only for genuinely new external authority, spend, destructive/irreversible effects, credentials/accounts, external communication, unauthorized production mutation, or materially divergent business decisions.

For Brian's own projects under `~/emdash/repositories/*`, a normal validated production deployment is standing-authorized when it is the direct finish line of the requested outcome. Build, test, deploy, verify production, and push the exact tested source without inserting a conversational approval checkpoint. This standing authority does not cover destructive production-data changes, secret rotation, payment/billing changes, bulk external communication, or unrelated infrastructure expansion.

Hydrate every material prompt before executing it. Use `bin/prompt-hydrator.ts` (or the Claude `UserPromptSubmit` adapter) to preserve the verbatim request, resolve live instructions/specs/code/dependencies, separate explicit/inferred/researched requirements, and select the focused-change or recursive greenfield SaaS cascade. A request such as `clone Notion` loads `rules/greenfield-saas-prompt-hydration.md` and continues research → OpenSpec → implementation → browser verification → gap closure.

The `decisionReadiness` gate is fail-closed: discovery is not loaded context. Material decisions wait for fresh evidence across applicable instructions/authority, OpenSpec/architecture, source/tests/runtime, Context7 or official installed-version documentation, market/users, competitors/substitutes, Cloudflare operations, and shared-platform ownership. After verification, implement every authorized in-scope improvement at confidence `>=0.8` with positive net value, refresh evidence, and stop after two consecutive rounds produce no new qualifying winner. This loop never invents deployment, paid, destructive, credential, or external-communication authority.

For recurring development and local host operations, read [control-plane/FLEET.md](control-plane/FLEET.md) and the matching profile under `machines/`. GitHub owns the per-project schedule; the persistent Ubuntu Proxmox VM is the primary host and prefers Codex for setup. OpenClaw orchestrates official subscription CLIs through Claw Router and direct OpenCode/DeepSeek. Main is normal; feature branches are exceptional. Do not schedule this skills repository.

## End-of-Round Parallel Ecosystem Closure (`agent-skills` + `theme.tools` + `install.doctor` + touched projects)

At the end of **every prompt round** — executed in **parallel** with final verification, deployment, and reporting (`bin/triad-end-of-turn-sync.ts`) — implement every safe, evidence-backed, in-scope recommendation that can be verified; reconcile relevant documentation and durable code comments; and evaluate reusable contributions to the canonical owners below plus other touched projects. Apply only beneficial, authorized, dependency-closed changes; record no-change or exact blockers instead of manufacturing churn or expanding authority.

1. **`heymegabyte/agent-skills` (for AI skills, rules & agent master prompts)** — updated under the **Minimum-Prompt Ecosystem Completeness Assumption**: always author and update skills assuming they *should have already been written* so that we write **as few prompts as possible (ideally one)** to finish **as complete a product (or entire multi-repo ecosystem) as possible**, by automatically expanding scope and executing via **massive agent parallelization swarms** (`Claude` + `Codex` + `Gemini` Frontier Triad + 80%+ `OpenCode` DeepSeek throughput swarms).
2. **`heymegabyte/theme.tools` (for site & application code)** — extracting reusable UI components (16 visual states, `0.333s` OKLCH transitions), themes, calculators, workflows, validators, hooks, and cross-site engines into the 28 canonical `@theme.tools/*` libraries.
3. **`heymegabyte/install.doctor` (for system & host code)** — extracting reusable dotfiles, shell environment defaults, lazy CLI shims (`cnf-build-shims`), daemon units, and workstation/server provisioning logic.

Applicable product design must integrate **PostHog, GA4, GTM, Langfuse, and Sentry** through consent-aware, redacted, correlated, environment-scoped contracts. Completion requires observed events/traces/releases in the intended environment; installed SDKs or configuration alone are not proof.

Load skills on demand via the skill router (`_router.md`). Each category has a `SKILL.md` with submodules listed in frontmatter.

## Key Files

- `CONVENTIONS.md` — shared constants, patterns, stack config
- `_router.md` — routes prompts to smallest useful skill subset
- `SKILL_PROFILES.md` — default bundles by product type (SaaS, API, Marketing, etc.)
- `llms.txt` — LLM-optimized index of all skills

## For AI Coding Tools

This repo is compatible with the agentskills.io open standard. Skills work in Claude Code, OpenAI Codex, Cursor, GitHub Copilot, VS Code, Windsurf, Augment, OpenHands, Gemini CLI, and 30+ other tools.

## Platform Variants (30 total)

Modern formats: `.cursor/rules/` (MDC) | `.windsurf/rules/` (trigger frontmatter) | `.augment/rules/` (type frontmatter) | `.github/instructions/` (applyTo frontmatter) | `.openhands/microagents/` | `.aiassistant/rules/` | `.kiro/steering/` | `.void/rules/`
Legacy formats: `.cursorrules` | `.windsurfrules` | `.clinerules` | `.rules` | `.augment-guidelines` | `.aider-conventions.md` | `.github/copilot-instructions.md`
Named formats: `AGENTS.md` | `GEMINI.md` | `AMP.md` | `CODEX.md` | `QODO.MD` | `replit.md`
Directory formats: `.amazonq/rules/` | `.junie/` | `.trae/rules/` | `.tabnine/guidelines/` | `.kilo/rules/` | `.roo/rules/` | `.continue/rules/` | `.agents/skills/` | `.bolt/` | `.cursor/BUGBOT.md`

Install: `claude plugin install heymegabyte/agent-skills`
Codex: Clone into `~/.codex/skills/` or `.agents/skills/`
npm: `npm i @heymegabyte/agent-skills`
<!-- EMDASH:POLICY:BEGIN id="operational-prompt-hydration" version="1.0.0" digest="sha256:4833e290e756aecb61e14bdcff1be6f01137730bc3a27b7445eb1a78dcad960e" source-revision="7c80712809480734bdbb4c01889cc91bf14067d4" -->
Hydrate engineering requests into complete intended outcomes using repository context, current research, explicit requirements, and recorded assumptions. Use a small team of role-based agents to challenge the architecture, then express the work in OpenSpec and execute independent tasks in parallel. Build reusable capabilities in theme.tools and consume its packages. Verify behavior, update documentation, and promptly commit and push coherent changes to main. Learn reusable lessons and user preferences from evidence. After delivering the requested outcome, implement applicable improvements and repeat across the product until no justified work remains or execution must pause. Preserve exact resumable state. Respect explicit scope, current user corrections, platform constraints, and existing authorization.

The policy is projected only through supported user-controlled repository, global, plugin, harness, coordinator, and worker surfaces. It never claims to replace provider-controlled system or developer instructions. Explicit user corrections, platform constraints, authorization boundaries, and higher-priority instructions remain controlling.
<!-- EMDASH:POLICY:END -->
