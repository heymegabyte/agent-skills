# Skill Router

Start with `01-operating-system/SKILL.md` and the active provider's instructions. Select the smallest route that covers the user's task. Use [project profiles](SKILL_PROFILES.md) for larger requests.

A category number such as `05` means the numbered directory's `SKILL.md`. A route such as `05/api-design-and-documentation` resolves to `05-architecture-and-stack/api-design-and-documentation.md` in the shared repository. Read references only as needed. For a portable install, use the skill ID reported by the client and follow its source link. Report missing resources instead of assuming an unavailable plugin, command or permission.

## Load by outcome

- Resolve an explicit skill first. Otherwise run `python3 bin/skill-router.py route --prompt-stdin --cwd PROJECT --offline` with the checkout and select the smallest useful match.
- Start product work with the user journey. Load frontend, backend, SEO or release guidance when it affects the next decision. Add specialists such as MCP administration, payments or social publishing only for their specific service.
- For constrained workers use the [Orca discovery check](skills/orca-coordination/references/hosts.md#diagnose-skill-discovery-pressure). Preserve mandatory controls and defer supporting material.

## Category Map

Each row lists reference filenames without the Markdown extension. Entry only means the category has no separate top-level reference document.

- **01 — Operating System** — `ai-native-coding`, `architecture-thought-loop`, `autonomous-orchestrator`, `context-engineering`, `one-line-saas`, `output-compression`
- **02 — Goal and Brief** — Entry only
- **04 — Preference and Memory** — `brian-decision-model`, `brian-voc-data`, `wisdom-and-human-psychology`
- **05 — Architecture and Stack** — `ai-technology-integration`, `api-design-and-documentation`, `auth-and-session-management`, `auth0-token-vault`, `background-jobs-and-workflows`, `cf-2026-updates`, `cf-agents-do-pattern`, `cf-auto-provision`, `cf-browser-rendering`, `cf-do-rate-limiter`, `cf-hyperdrive`, `cf-rag-vectorize-pattern`, `cf-saas-template-stack`, `cf-websocket-do-pattern`, `cf-workflows-pattern`, `cf-zero-trust-access`, `coolify-docker-proxmox`, `drizzle-orm-and-migrations`, `dynamic-sitemap-from-d1`, `enterprise-multi-tenancy`, `heartbeat-polling`, `mcp-and-cloud-integrations`, `multi-tenant-subdomain-provisioning`, `openapi-generation`, `shared-api-pool`
- **06 — Build and Slice Loop** — `admin-dashboard`, `ai-chat-widget`, `blog-and-content-engine`, `build-breaking-rules`, `chat-native-dashboard`, `contact-forms-and-endpoints`, `copilot-and-ai-features`, `custom-error-pages`, `data-tables`, `domain-provisioning`, `easter-eggs`, `empty-states-and-loading`, `file-uploads-and-storage`, `internationalization`, `keyboard-shortcuts-and-command-palette`, `microcopy-library`, `notification-center`, `onboarding-and-first-run`, `parallel-swarm-planning`, `pre-digested-builds`, `pwa-kit`, `realtime-and-websockets`, `rich-text-editor`, `site-search`, `stripe-first-donations`, `web-manifest-system`, `webhook-system`
- **07 — Quality and Verification** — `accessibility-gate`, `adversarial-testing`, `agentic-security`, `audio-video-sync`, `build-breaking-rules`, `chrome-and-browser-workflows`, `completeness-verification`, `computer-use-automation`, `contract-testing`, `e2e-accumulation`, `eval-driven-development`, `evidence-collection`, `llm-evals`, `performance-optimization`, `picovoice-eagle-biometric`, `security-hardening`, `semgrep-codebase-rules`, `slop-detection`, `spec-driven-development`, `stagehand-ai-fallback`, `stagehand-ai-testing`, `tdd-verification`, `testing-matrices`, `typescript-engineering`, `ui-completeness-sweep`, `visual-inspection-loop`, `visual-regression`, `wcag-2-2-2026`
- **08 — Deploy and Runtime** — `backup-and-disaster-recovery`, `changelog-and-releases`, `ci-cd-pipeline`, `critical-css`, `font-subsetting`, `gh-fix-ci`, `launch-day-sequence`, `pipeline-health-check`, `r2-lifecycle`, `service-worker`, `uptime-and-health`
- **09 — Brand and Content** — `ai-search-geo`, `build-breaking-rules`, `documentation-and-codebase-hygiene`, `email-templates`, `grammar-audit`, `per-route-metadata`, `seo-and-keywords`, `social-automation`
- **10 — Experience and Design** — `build-breaking-rules`, `cinematic-doctrine`, `design-tokens`
- **11 — Motion and Interaction** — `build-breaking-rules`
- **12 — Media Orchestration** — `30-ideogram-methods`, `ai-video-resolution-cost-policy`, `build-breaking-rules`, `compression-pipeline`, `image-optimization`, `image-profiling`, `lightbox-classifier`, `media-prompts`, `notebooklm-pipeline`, `og-card-pipeline`, `og-image-generation`, `social-brand-hex`, `technical-diagramming`
- **13 — Observability and Growth** — `activation-funnel`, `analytics-configuration`, `conversion-optimization`, `email-marketing-and-listmonk`, `feature-flags-and-experiments`, `mcp-server-registry`, `sentry-alert-rules`, `square-payments`, `stripe-billing`, `user-feedback-collection`, `workers-tracing-otlp`
- **14 — Independent Idea Engine** — Entry only
- **15 — Site Generation** — `bolt-artifact-protocol`, `build-breaking-rules`, `build-prompts`, `domain-features`, `homepage-block-library`, `local-seo`, `media-acquisition`, `non-technical-owner-onboarding`, `page-set-expansion`, `pseo-templates`, `quality-gates`, `research-pipeline`, `small-business-mode`, `source-fidelity-loop`, `template-improvements-100`, `template-system`
- **16 — Cinematic Website Prime Directive** — Entry only
- **21 — App Foundation** — Entry only
- **22 — Visual Experience** — Entry only
- **23 — Content and SEO** — Entry only
- **24 — Functional** — Entry only
- **25 — Quality and Performance** — Entry only
- **26 — Platform and Delivery** — Entry only
- **27 — Trust and Compliance** — Entry only
- **28 — CF Integrations Reference** — Entry only

## Task Routing

- **Cross-client work, missing Orca or duplicate tools** → [swarmlink](skills/swarmlink/SKILL.md). Paperclip governs ownership. Use [Orca](skills/orca-coordination/SKILL.md) only on a verified host and [Paperclip coordination](skills/paperclip-coordination/SKILL.md) for assistant, agent and company skill setup.
- **Remote tools and application access** → [Cloudflare portal](skills/cloudflare-portal/SKILL.md) for shared tools and [Composio](skills/composio-mcp/SKILL.md) exclusively through [LiteLLM](skills/litellm-routing/SKILL.md) for qualified operators.
- **Web skill discovery** → [Codex](skills/codex-portal/SKILL.md), [Claude Code](skills/claude-portal/SKILL.md) or [Antigravity and Gemini](skills/google-portal/SKILL.md). Verify account connections separately from repository discovery.
- **Provider setup, skills or MCP parity** → `01`, `04`, `rules/agent-provider-policy.md`, `control-plane/INSTRUCTION-POLICY.md`, `mcp-estate-control-plane/SKILL.md`. Keep native credentials, tools, approvals and model settings scoped to their client.
- **OpenClaw, fleet orchestration or runner context** → `openclaw-integration/SKILL.md`. Use `control-plane/RUNTIME.md` for coding turns and `control-plane/FLEET.md` for host configuration.

- **Code relationships, context indexing, or checkpoint recovery** → `01-operating-system/context-engineering.md`
- **RTK installation, diagnosis, shell filtering, recovery, or savings analysis** → `01-operating-system/output-compression.md`
- **Doctrinal principles** → `rules/agent-resilience-discipline.md`, `rules/backwards-compatibility-removal-cadence.md`, `rules/blast-radius-minimization.md`, `rules/conditional-ci-gates.md`, `rules/cost-per-request-accountability.md`, `rules/customer-facing-changelog.md`, `rules/data-residency-by-default.md`, `rules/error-budget.md`, `rules/fail-fast-build-fail-soft-prod.md`, `rules/mcp-auth-options.md`, `rules/mcp-server-hardening.md`, `rules/one-way-two-way-doors.md`, `rules/pii-handling-discipline.md`, `rules/production-observability-default-on.md`, `rules/root-cause-validator-findings.md`, `rules/state-is-the-enemy.md`, `rules/structured-logging.md`, `rules/supply-chain-integrity.md`, `rules/sync-ui-async-backing.md`, `rules/ttfr-north-star.md`, `rules/uuid-version-discipline.md`, `rules/vendor-risk-tiering.md`, `rules/webhook-as-skill-pattern.md`, `rules/working-backwards.md`
- **New project** → `02`, `05`, `06`, `09`, `21`, `rules/parallel-multi-swarm-orchestration.md`
- **Complete SaaS or reference-product build** → `01/one-line-saas`, `rules/context-hydration.md`, `rules/greenfield-saas-prompt-hydration.md`, `rules/complete-saas-before-first-review.md` and the SaaS Application profile. Hydrate the brief, inspect product gaps and follow `commands/process.md`. Verify the running release and user journeys with negative controls. Keep a narrow fix scoped to the reported issue.
- **Build feature** → `05`, `06`, `07`, `24`, `rules/parallel-multi-swarm-orchestration.md`, `rules/feature-expansion-mandate.md`
- **Go CLI / TUI / terminal prompts / aid / install.doctor** → `rules/terminal-styling.md`, `rules/package-preference-registry.md`, `rules/agent-provider-policy.md`, `05`
- **Rust / WASM / native runner** → `05`, `rules/cloudflare-hostable-supervisor.md`, `07/performance-optimization`
- **OnePrompt / projectsites.dev / streaming build / incremental preview** → `rules/event-sourced-build-progress.md`, `06`, `10`
- **TypeScript compiler workflows / theme-ts-references** → `07/typescript-engineering`
- **Debug / CI failure** → `07/spec-driven-development`, `08/pipeline-health-check`. Use `08/gh-fix-ci` for an existing GitHub Actions failure. Keep Actions disabled by default.
- **Deploy / launch** → `08`, `26` — add `09` if SEO/content changed
- **Design / frontend polish** → `09`, `10`, `11`, `12`, `22`
- **SEO / copy** → `09`, `23` — add `06/blog-and-content-engine` or `13/analytics-configuration` when relevant
- **Billing / auth** → `05/auth-and-session-management`, `05/enterprise-multi-tenancy`, `06/webhook-system`, `13/stripe-billing`
- **File uploads / admin / data grids** → `06/file-uploads-and-storage`, `06/admin-dashboard`, `06/data-tables`
- **Realtime / AI features** → `05/ai-technology-integration`, `06/realtime-and-websockets`, `06/ai-chat-widget`, `06/copilot-and-ai-features`
- **Growth / analytics** → `13` — add `09/social-automation` when publishing
- **Brainstorm / ideas** → `14`, `02`
- **Plan / code review / worktree / finish branch (process)** → `02`, `commands/process.md`, `rules/openspec-change-ownership.md`, `rules/main-only-branch.md`
- **Motion / animation** → `11`, `10`
- **Chat / messaging UI** → `06/chat-native-dashboard`, `06/realtime-and-websockets`, `06/notification-center`
- **Microcopy / UX writing** → `06/microcopy-library`, `09`
- **Evidence / screenshots** → `07/evidence-collection`, `07/visual-inspection-loop`
- **Enterprise / multi-tenant** → `05/enterprise-multi-tenancy`, `05/auth-and-session-management`, `13/stripe-billing`
- **Infra / self-hosted** → `05/coolify-docker-proxmox`, `05/cf-auto-provision`, `08/uptime-and-health`
- **Personal preferences or memory** → `04`
- **Prompt synthesis / OpenSpec orchestration / instruction distribution** → `rules/context-hydration.md`, `rules/parallel-multi-swarm-orchestration.md`, `rules/openspec-change-ownership.md`, `control-plane/INSTRUCTION-POLICY.md`
- **Iterative loop arcs / doctrinal extraction** → `rules/loop-driven-development.md`, `01/autonomous-orchestrator`, `rules/monitor-orchestration.md`
- **Security audit** → `07/agentic-security`, `07/security-hardening`, `07/semgrep-codebase-rules`, `27`
- **AI site generation** → `15` — add `09`, `10`, `12` for brand/design/media
- **Website rebuild / clone / "optimize {domain}" / "enhanced version of {site}"** → `15/page-set-expansion`, `15/source-fidelity-loop`, `15/local-seo`, `16`, `09`, `12` — add `15/research-pipeline` for deep research. Auto-applies `rules/source-site-enhancement.md` + `rules/i18n-by-demographics.md`.
- **CF Workers / Durable Objects / edge patterns** → `05/cf-agents-do-pattern`, `05/cf-do-rate-limiter`, `05/cf-websocket-do-pattern`, `05/cf-workflows-pattern`, `05/cf-zero-trust-access`, `05/cf-browser-rendering`, `05/cf-hyperdrive`, `28`
- **RAG / vector search / AI on Workers** → `05/cf-rag-vectorize-pattern`, `05/cf-agents-do-pattern`, `07/llm-evals`
- **PWA / service worker / manifest** → `06/pwa-kit`, `06/web-manifest-system`, `08/service-worker`
- **OG images / media pipeline** → `12/og-card-pipeline`, `12/og-image-generation`, `12/image-optimization`
- **Payments (Stripe+Link default / Square on request)** → `rules/payments.md`, `13/stripe-billing`. Use `06/stripe-first-donations` for donations and `13/square-payments` only when explicitly requested.
- **Small business / local SEO** → `15/small-business-mode`, `15/local-seo`, `09/per-route-metadata`
- **Accessibility / WCAG** → `07/accessibility-gate`, `07/wcag-2-2-2026`, `25`
- **Programmatic SEO** → `15/pseo-templates`, `09/seo-and-keywords`, `09/ai-search-geo`
- **Workers tracing / observability** → `13/workers-tracing-otlp`, `13/analytics-configuration`, `13/sentry-alert-rules`
- **Cost / quota / promo credits / cloud sessions** → `rules/account-entitlements.md`, `rules/model-routing.md`, `rules/opus-quota-fallback.md`

## File Hints

- `wrangler.toml`, `wrangler.jsonc`, `wrangler.json` → `05`, `08`
- `schema.ts`, `drizzle/**` → `05/drizzle-orm-and-migrations`
- `.github/workflows/**` → `08/ci-cd-pipeline`, `08/gh-fix-ci` for existing workflows
- `*.spec.ts`, `*.test.ts` → `07`
- `*.css`, `*.scss` → `10`, `11`
- `blog/**`, `posts/**` → `06/blog-and-content-engine`, `09/seo-and-keywords`
- `api/webhooks/**` → `06/webhook-system`
- `api/stripe*` → `13/stripe-billing`
- `api/uploads/**` → `06/file-uploads-and-storage`
- `api/realtime/**` → `06/realtime-and-websockets`
- `inngest/**`, `*workflow*` → `05/background-jobs-and-workflows`, `05/cf-workflows-pattern`
- `durable-objects/**`, `*do.ts` → `05/cf-agents-do-pattern`, `05/cf-do-rate-limiter`, `05/cf-websocket-do-pattern`
- `*.tsx`, `*.jsx`, `vite.config.ts` → `rules/frontend-stack.md`, `06`, `10`, `22` for React and Vite
- `og/**`, `og-image*` → `12/og-card-pipeline`, `12/og-image-generation`
- `fonts/**`, `*.woff2` → `08/font-subsetting`
- `sw.ts`, `service-worker*` → `08/service-worker`, `06/pwa-kit`
- `semgrep/**`, `.semgrepignore` → `07/semgrep-codebase-rules`
- `coolify/**`, `docker-compose*` → `05/coolify-docker-proxmox`
- `CLAUDE.md`, `.claude/**`, `AGENTS.md`, `CODEX.md`, `GEMINI.md`, `.gemini/**`, `.codex/**`, `.opencode/**`, `opencode.json`, `opencode.jsonc`, `.agents/skills/**`, `.cursor/**`, `.windsurf/**` → `01`, `rules/agent-provider-policy.md`, `control-plane/INSTRUCTION-POLICY.md`
- `package.json`, `tsconfig.json` → `05`
- `go.mod`, `cmd/**`, `*.go` → `rules/terminal-styling.md`, `05`
- `Cargo.toml`, `*.wasm` → `05`, `07/performance-optimization`
- `**/container.ts`, `**/site-generation.ts`, `Dockerfile` → `15`, `05`
- `**/prompts/*.prompt.md` → `15`
- `vectorize/**`, `*embeddings*`, `*rag*` → `05/cf-rag-vectorize-pattern`
- `sitemap*` → `05/dynamic-sitemap-from-d1`, `09/per-route-metadata`
- `*mcp*`, `*tool-server*` → `05/mcp-and-cloud-integrations`, `13/mcp-server-registry`

## Agent Library

Use [the shared agent directory](agents/) as the source of truth. Select by role, check provider support and preserve the profile's boundaries. Names in parentheses are aliases for the same file. They do not provide independent review. Use `rules/agent-provider-policy.md` for model selection and `rules/openspec-change-ownership.md` for dispatch.

- `a11y-auditor`
- `accessibility-auditor`
- `appsec`
- `architect`
- `backend-engineer`
- `browser-operator`
- `ceo` (`meta-orchestrator`)
- `changelog-drafter`
- `changelog-generator`
- `code-simplifier`
- `completeness-checker`
- `computer-use-operator`
- `content-writer`
- `cost-estimator`
- `database-engineer`
- `dead-code-remover`
- `dependency-auditor`
- `deploy-verifier`
- `devsecops`
- `finops`
- `formatter`
- `fullstack-engineer` (`full-stack-engineer`)
- `growth-strategist`
- `hr` (`hr-director`)
- `incident-responder`
- `information-architect`
- `media-orchestrator`
- `migration-agent`
- `model-router`
- `motion-choreographer`
- `performance-engineer`
- `performance-profiler`
- `product-manager`
- `qa-verification` (`test-writer`)
- `refactorer`
- `release-manager`
- `renamer`
- `resource-broker`
- `security-reviewer`
- `seo-auditor`
- `sre`
- `summarizer`
- `support-dispatcher`
- `swarm-dispatcher`
- `technical-writer`
- `theme-tools-designer` (`theme.tools-designer`, `ui-ux-designer`)
- `transcriber`
- `ui-designer`
- `visual-qa`
