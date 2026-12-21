<div align="center">
  <a href="https://github.com/heymegabyte/agent-skills">
    <img width="148" alt="Emdash Skills" src="https://raw.githubusercontent.com/heymegabyte/agent-skills/main/logo.png" />
  </a>
  <h1>Emdash Skills</h1>
  <p><strong>Complete solo-SaaS-founder platform for 32+ AI coding tools.<br/>One-line prompts → deployed products on Cloudflare Workers.</strong></p>
</div>

<div align="center">
  <a href="https://github.com/heymegabyte/agent-skills"><img alt="GitHub Stars" src="https://img.shields.io/github/stars/heymegabyte/agent-skills?logo=github&logoColor=white&style=for-the-badge&color=060610" /></a>
  <a href="https://megabyte.space"><img alt="Homepage" src="https://img.shields.io/website?down_color=%23FF4136&down_message=Down&label=Homepage&logo=home-assistant&logoColor=white&up_color=%232ECC40&up_message=Up&url=https%3A%2F%2Fmegabyte.space&style=for-the-badge" /></a>
  <a href="https://github.com/heymegabyte/agent-skills/blob/main/LICENSE"><img alt="License: Rutgers" src="https://img.shields.io/badge/License-Rutgers-7C3AED?logo=open-source-initiative&logoColor=white&style=for-the-badge" /></a>
  <a href="https://github.com/heymegabyte/agent-skills/issues"><img alt="Issues" src="https://img.shields.io/github/issues/heymegabyte/agent-skills?logo=github&logoColor=white&style=for-the-badge&color=00E5FF" /></a>
  <a href="https://www.npmjs.com/package/@heymegabyte/agent-skills"><img alt="npm" src="https://img.shields.io/npm/v/@heymegabyte/agent-skills?logo=npm&logoColor=white&style=for-the-badge&color=50AAE3" /></a>
  <a href="https://jsr.io/@heymegabyte/agent-skills"><img alt="JSR" src="https://img.shields.io/jsr/v/@heymegabyte/agent-skills?logo=jsr&logoColor=white&style=for-the-badge&color=7C3AED" /></a>
</div>

<br/>

<div align="center">
  <code>23 categories</code> · <code>229 doctrine rules</code> · <code>55 agents</code> · <code>37 commands</code> · <code>37 platform variants</code><br/>
  <a href="https://agent.megabyte.space"><strong>Showcase Website</strong></a>
</div>

## Persistent AI fleet

Run recurring project loops on the persistent Ubuntu host independently of GitHub Actions. Leave Actions disabled by default and reserve manual dispatch for explicit one-off commands. OpenClaw routes official Codex/Claude profiles through Claw Router; OpenCode uses DeepSeek directly. [Fleet operation](control-plane/FLEET.md), [primary machine profile](https://github.com/heymegabyte/agent-skills/blob/main/machines/ubuntu-proxmox-primary.md), [Linux bootstrap](https://github.com/heymegabyte/agent-skills/blob/main/bootstrap/linux.sh) and [workflow pin propagation](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/update-callers.py) are canonical. The control UI lives in `heymegabyte/agent.megabyte.space`; website publishing is currently excluded.

[OpenClaw integration skill](openclaw-integration/SKILL.md), [skills doctor](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/skills-doctor.py), [portfolio health](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/portfolio-health.py), and the [ranked optimization review: 9 of 30 ideas implemented](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/research/openclaw-optimization/_ideas.md) cover runtime integration and verification. Coding turns use [RUNTIME.md](control-plane/RUNTIME.md); the full fleet policy is for operations.

## Start here

Find the smallest relevant set of skills in the [router](_router.md). For a new product, choose a [profile](SKILL_PROFILES.md). For existing projects, open the relevant category in the table below and follow its module links. The [command directory](https://github.com/heymegabyte/agent-skills/tree/main/commands/) lists the available command templates.

### When to Use

| Building... | Skills Load | Install |
|---|---|---|
| **SaaS product** | 01-OS → 02-Brief → 05-Arch → 06-Build → 07-QA → 08-Deploy + all agents | [Claude Code plugin](#install) |
| **API / backend** | 01-OS → 05-Arch → 06-Build → 08-Deploy → 13-Observability | `npm i @heymegabyte/agent-skills` |
| **Marketing site** | 01-OS → 09-Brand → 10-Design → 11-Motion → 12-Media | `npm i @heymegabyte/agent-skills` |
| **Features on existing project** | 01-OS → 06-Build → 07-QA (skill router auto-selects from context) | [Claude Code plugin](#install) |
| **Just rules for your AI tool** | No skills — use a platform variant file directly | See [37 variants](#cross-platform-support-37-variants) below |

## How It Works

```
┌─────────────────────────────────────────────────────────────────┐
│                        YOUR PROMPT                              │
│              "Build a SaaS for dog walkers"                     │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                     SKILL ROUTER                                │
│  Matches prompt → loads smallest useful subset of skills        │
│  01-OS always loaded │ then 02-Brief → 05-Arch → 06-Build      │
└───────────────────────────┬─────────────────────────────────────┘
                            │
              ┌─────────────┼─────────────┐
              ▼             ▼             ▼
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │ ARCHITECT│  │ PARALLEL │  │ PARALLEL │
        │  (Opus)  │  │  BUILD   │  │  VERIFY  │
        │          │  │ 3-5 agents│  │ 3 agents │
        │ repo-map │  │ frontend │  │ deploy   │
        │ task graph│  │ backend  │  │ seo      │
        │ seams    │  │ content  │  │ visual   │
        └──────────┘  │ media    │  │ a11y     │
                      │ tests    │  └──────────┘
                      └──────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      HARD GATES                                 │
│  Playwright 6bp ✓ │ Vision ≥9/10 ✓ │ Lighthouse A11y ≥95 ✓     │
│  axe-core 0 ✓ │ SEO GREEN ✓ │ 0 errors ✓ │ Flesch ≥60 ✓       │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │   DEPLOYED   │
                    │ CF Workers   │
                    │   + purged   │
                    └──────────────┘
```

## Install

The package/plugin commands below install tool content. Canonical policy projection, explicit-source fleet synchronization, updates, rollback, managed-block ownership and provider limitations are documented in the [instruction policy operations runbook](control-plane/INSTRUCTION-POLICY.md). These user-controlled files and wrappers do not replace provider-controlled system or developer instructions.

```bash
# GitHub CLI with skill support
gh skill install heymegabyte/agent-skills

# Claude Code plugin
claude plugin marketplace add heymegabyte/agent-skills
claude plugin install claude-skills@claude-skills

# npm (package contents are listed in package.json)
npm i @heymegabyte/agent-skills

# Verify prompt hydration with Node.js 24+ from the consumer project
printf '%s' 'Fix a typo in the README' | ./node_modules/.bin/emdash-hydrate-prompt --prompt-stdin --format json

# JSR
npx jsr add @heymegabyte/agent-skills

# Manual explicit checkout (do not make ~/.agentskills an ambiguous source)
git clone https://github.com/heymegabyte/agent-skills agent-skills
git -C agent-skills rev-parse HEAD
```

The npm command, explicit wrapper and native hook share a JavaScript launcher.
It strips types in memory for the bundled hydration modules only.
Install Python 3.9+ and PyYAML 6 for the hook's skill router.
Use stdin for multiline prompts or prompts that begin with two hyphens.

Codex and OpenCode can discover the checkout’s `.agents/skills/` directories. Keep the rest of the checkout alongside them so relative links resolve. Use [Codex skills](https://developers.openai.com/codex/skills/) or [OpenCode skills](https://opencode.ai/docs/skills/) for installation outside this project.

To verify Gemini CLI skill discovery, run `gemini skills list` from a trusted
checkout or from the unpacked npm archive's `package/` directory. The
`Location` for each workspace skill should point to that directory's
`.agents/skills/<name>/SKILL.md`. This command lists skills without a model
request. See [Gemini CLI skill discovery](https://geminicli.com/docs/cli/using-agent-skills/).

See the [portability reference](reference/multi-harness-portability.md) for native discovery paths, duplicate names and project context. From a source checkout run `npm run check:catalog` to verify the release entries and archive.

## Cross-Platform Support (37 variants)

The [platform manifest](platforms.json) counts tracked files and directories, including compatibility formats. A client can have several entries. Check the client’s discovery rules and the contents of your installation before relying on a file.

| Format | Path | Notes |
|--------|------|-------|
| **Cursor** (modern) | `.cursor/rules/emdash-skills.mdc` | MDC frontmatter: `alwaysApply: true` |
| **Windsurf** (modern) | `.windsurf/rules/emdash-skills.md` | `trigger: always_on` |
| **Augment** (modern) | `.augment/rules/emdash-skills.md` | `type: always_apply` |
| **Copilot** (path-specific) | `.github/instructions/emdash-skills.instructions.md` | `applyTo: "**"` |
| **OpenHands** | `.openhands/microagents/repo.md` | Plain markdown |
| **Cursor** (legacy) | `.cursorrules` | Single-file format |
| **Windsurf** (legacy) | `.windsurfrules` | Single-file format |
| **Cline** | `.clinerules` | Single-file format |
| **Copilot** (repository-wide) | `.github/copilot-instructions.md` | [Repository instructions](https://docs.github.com/en/copilot/concepts/prompting/response-customization) |
| **Augment** (legacy) | `.augment-guidelines` | Single-file format |
| **Aider** | `.aider-conventions.md` | [Load with](https://aider.chat/docs/usage/conventions.html) `--read .aider-conventions.md` |
| **Zed** | `.rules` | Plain markdown |
| **OpenCode** | `AGENTS.md` + `.agents/skills/` | Workspace instructions and skills |
| **Codex** | `AGENTS.md` + `.agents/skills/` | `CODEX.md` needs [fallback configuration](https://developers.openai.com/codex/guides/agents-md/) and is skipped when `AGENTS.md` applies in the same directory |
| **Gemini CLI** | `GEMINI.md` + `.agents/skills/` | Workspace instructions and discoverable skills |
| **Amp** | `AGENTS.md` | [Project instructions](https://ampcode.com/docs/customize/agents-md). `AMP.md` is a compatibility copy |
| **Replit** | `replit.md` | Plain markdown |
| **Devin** | `.devin/skills/emdash/SKILL.md` | SKILL.md with frontmatter |
| **Goose** | `.goose/recipes/emdash-skills.yaml` | YAML recipe format |
| **AGENTS.md** | `AGENTS.md` | Devin, Jules, Copilot, OpenHands |
| **Amazon Q** | `.amazonq/rules/` | Directory format |
| **JetBrains Junie** | `.junie/guidelines.md` | Plain markdown |
| **Trae** | `.trae/rules/project_rules.md` | ByteDance IDE |
| **Tabnine** | `.tabnine/guidelines/guidelines.md` | Directory format |
| **Kilo Code** | `.kilo/rules/` | Project rules |
| **Roo Code** | `.roo/rules/` | [Archived May 2026](https://github.com/RooCodeInc/Roo-Code) |
| **Continue.dev** | `.continue/rules/` | Directory format |
| **JetBrains AI** | `.aiassistant/rules/emdash-skills.md` | Separate from Junie |
| **Kiro** (AWS) | `.kiro/steering/emdash-skills.md` | Workspace steering |
| **Void** | `.void/rules/emdash-skills.md` | Open-source VS Code fork |
| **Qodo** | `QODO.MD` | Compatibility file |
| **Bolt.new** | `.bolt/promptfile` | Plain text instructions |
| **Cursor BugBot** | `.cursor/BUGBOT.md` | Per-directory code review |

## Skill Categories

The table counts top-level reference documents alongside each category’s SKILL.md. Numbering preserves stable paths after earlier categories were merged.

| # | Category | Docs | What It Handles |
|--:|----------|:----:|-----------------|
| 01 | [Operating System](01-operating-system/SKILL.md) | 6 | Core policy, autonomy, parallelization, AI-native coding, output compression |
| 02 | [Goal & Brief](02-goal-and-brief/SKILL.md) | — | Product thesis from a domain name, business model inference |
| 04 | [Preference & Memory](04-preference-and-memory/SKILL.md) | 3 | Voice of Customer data, user preferences, behavioral psychology |
| 05 | [Architecture & Stack](05-architecture-and-stack/SKILL.md) | 25 | CF Workers, Hono, Drizzle v1-rc, Coolify, MCP, auth, API design, multi-tenancy |
| 06 | [Build & Slice Loop](06-build-and-slice-loop/SKILL.md) | 27 | Forms, search, blog, i18n, PWA, webhooks, admin, data tables, chat |
| 07 | [Quality & Verification](07-quality-and-verification/SKILL.md) | 28 | E2E, a11y, security hardening, perf, visual QA, adversarial, AI testing |
| 08 | [Deploy & Runtime](08-deploy-and-runtime-verification/SKILL.md) | 11 | CI/CD, launch-day sequence, uptime, backup, changelog, GitHub CI fix |
| 09 | [Brand & Content](09-brand-and-content-system/SKILL.md) | 8 | SEO engine, copy system, email templates, social automation |
| 10 | [Design System](10-experience-and-design-system/SKILL.md) | 3 | Anti-slop design, dark-first, bold typography, CSS architecture |
| 11 | [Motion & Interaction](11-motion-and-interaction-system/SKILL.md) | 1 | Scroll-driven animations, View Transitions, reduced-motion |
| 12 | [Media Orchestration](12-media-orchestration/SKILL.md) | 12 | Image/video generation, AI prompts, compression, OG previews, diagramming |
| 13 | [Growth & Observability](13-observability-and-growth/SKILL.md) | 11 | Stripe billing, analytics, Sentry alerts, email, experiments, CRO |
| 14 | [Idea Engine](14-independent-idea-engine/SKILL.md) | — | Autonomous research, evidence-backed improvement proposals |
| 15 | [Site Generation](15-site-generation/SKILL.md) | 16 | Full-corpus rebuild, slot-first GPT Image 2 media, NotebookLM podcast/infographic/video, citations |
| 16 | [Cinematic Website](16-cinematic-website-prime-directive/SKILL.md) | — | 100-rule prime directive: cinematic UX, PWA, JSON-LD, CWV, a11y, integrations, TDD, deploy |
| 21 | [App Foundation](21-app-foundation/SKILL.md) | — | Tenancy, identity, onboarding and core product requirements |
| 22 | [Visual & Experience](22-visual-experience/SKILL.md) | — | Layout, interaction states, responsive design and polish |
| 23 | [Content & SEO](23-content-seo/SKILL.md) | — | Copy, structured data and search discoverability |
| 24 | [Functional](24-functional/SKILL.md) | — | Complete workflows and functional acceptance criteria |
| 25 | [Quality & Performance](25-quality-performance/SKILL.md) | — | Performance budgets, accessibility and regression checks |
| 26 | [Platform & Delivery](26-platform-delivery/SKILL.md) | — | Deployment, environment setup and operational readiness |
| 27 | [Trust & Compliance](27-trust-compliance/SKILL.md) | — | Privacy, compliance and user trust |
| 28 | [CF Integrations Reference](28-cf-integrations-reference/SKILL.md) | — | Cloudflare service selection and integration patterns |

## Agents

```
         AGENT ROUTING BY MODEL TIER

  ┌─────────────────────────────────────┐
  │            OPUS (heavy)             │
  │  Architecture │ Security │ Vision   │
  │  Completeness │ Meta-orchestration  │
  ├─────────────────────────────────────┤
  │           SONNET (standard)         │
  │  Build │ Test │ Deploy │ Debug      │
  │  Migrate │ Profile │ Simplify      │
  │  Dependencies │ Incidents │ CU-op  │
  ├─────────────────────────────────────┤
  │            HAIKU (fast)             │
  │  Content │ SEO │ A11y │ Changelog  │
  │  Cost estimation                    │
  └─────────────────────────────────────┘
```

| Agent | Model | Effort | Purpose |
|-------|:-----:|:------:|---------|
| **architect** | Opus | max | Repo-map generation, task graphs, architectural seams |
| **completeness-checker** | Opus | max | Zero Recommendations Gate — nothing ships incomplete |
| **meta-orchestrator** | Opus | max | Cross-agent coordination and task graph execution |
| **security-reviewer** | Opus | max | OWASP Top 10:2025, secrets exposure, CSP audit |
| **visual-qa** | Opus | max | Screenshot all 6 breakpoints, AI vision layout detection |
| **code-simplifier** | Sonnet | high | Reduce complexity while preserving all functionality |
| **computer-use-operator** | Sonnet | high | Native macOS app automation via Computer Use MCP |
| **dependency-auditor** | Sonnet | high | Package security, license compliance, update strategy |
| **deploy-verifier** | Sonnet | high | Post-deploy smoke tests at 6 breakpoints |
| **incident-responder** | Sonnet | high | Sentry-triggered triage, root cause, auto-fix PRs |
| **migration-agent** | Sonnet | high | Framework/DB/API migration with rollback safety |
| **performance-profiler** | Sonnet | high | Core Web Vitals analysis, bundle audit, runtime profiling |
| **test-writer** | Sonnet | high | TDD-first Playwright E2E + Vitest units, stable selectors |
| **accessibility-auditor** | Haiku | low | axe-core WCAG 2.2 AA audits and remediation guidance |
| **changelog-generator** | Haiku | low | Conventional commit parsing, user-outcome release notes |
| **content-writer** | Haiku | low | Marketing copy, microcopy, alt text, SEO content |
| **cost-estimator** | Haiku | low | Cloudflare Workers cost forecasting and free-tier warnings |
| **seo-auditor** | Haiku | low | Title, meta, H1, JSON-LD, OG tags, sitemap validation |
| **notebooklm-orchestrator** | Sonnet | high | Podcast (ElevenLabs) + infographic + explainer video pipeline per site |

## Hard Gates

Every deploy must clear all gates. No exceptions. No overrides.

| Gate | Threshold | Tool |
|------|:---------:|------|
| E2E Tests | 0 failures @ 6 breakpoints | Playwright v1.63+ |
| Visual QA | ≥ 9/10 | AI vision (Claude Sonnet 4.6 default; current OpenAI multimodal fallback) |
| Accessibility | ≥ 95 | Lighthouse |
| Performance | ≥ 90 | Lighthouse |
| SEO and best practices | ≥ 95 each | Lighthouse |
| A11y Violations | 0 | axe-core |
| SEO Score | GREEN | Yoast-equivalent |
| Console Errors | 0 | Browser DevTools |
| Placeholders | 0 | Content sweep |
| Readability | Flesch ≥ 60 | Copy audit |

## Stack

```
  REQUEST FLOW

  Browser ──→ CF Workers ──→ Hono RPC ──→ Drizzle v1-rc ──→ D1/Neon
     │              │             │              │
     │         KV/Upstash    Zod valid.     Migrations
     │              │             │
     ├── Clerk (auth)        Turnstile
     ├── Stripe (pay)        Amazon SES (email)
     ├── PostHog (analytics) Sentry (errors)
     └── GA4/GTM (tracking)  Inngest (jobs)
```

Canonical stack table + version pins: [CONVENTIONS.md](CONVENTIONS.md) § Stack.

## Templates

| Template | Purpose |
|----------|---------|
| `acceptance-criteria.md` | Structured AC with testable conditions |
| `adr-template.md` | Architecture Decision Records |
| `brief.md` | Product brief from domain name |
| `launch-checklist.md` | Pre-launch verification checklist |
| `product-intent.yaml` | Machine-readable product definition |
| `qa-report.json` | [Six-width visual QA draft and evidence checks](07-quality-and-verification/completeness-verification.md#record-the-review) |
| `repo-map.md` | Codebase architecture map |
| `saas-feature-manifest.md` | Complete SaaS feature matrix |
| `session-learning.md` | Post-session knowledge extraction |
| `starter-scaffold.md` | New project scaffolding guide |
| `semgrep-rules/` | Custom Semgrep rules for codebase enforcement |
| `task-graph.json` | Planning example with dependencies, skill references and estimated minutes |

Run `node bin/check-task-graph.ts` to validate the bundled plan or pass a copied plan as the first argument. Use the numbered skill directory names from this checkout.
Update the edge list and earliest ready waves when changing dependencies. Set the duration to the longest dependency chain in minutes, before staffing or queue delays.
Each task must lead to the single final task. The checker never launches workers or publishes changes. The separate SCRUM planning command emits a task array for its own consumer.

## Tools

| Script | Purpose |
|--------|---------|
| `bin/check-required-keys.sh` | API Key Gate helper — verifies per-mode required keys present, JSON output + audit log |
| `bin/emdash-quick-lint` | Staged-file linting (ESLint+Prettier+ShellCheck) |
| `bin/emdash-secret-scan` | Pre-commit secret detection via `detect-secrets` |
| `bin/emdash-cost-check` | Quick Cloudflare cost estimate from wrangler.toml |
| `scripts/discover-secrets.sh` | Inventory all available API keys across sources |
| `scripts/gpt4o-vision-analyze.sh` | Review a local screenshot with the Codex subscription CLI and return structured JSON |
| `scripts/validate-skills.sh` | Check skill metadata, portable directory names and local references |
| `scripts/visual-tdd-loop.sh` | Capture and review six viewport sizes. Fix and redeploy separately before retrying |

Run `npm ci --ignore-scripts` before packaging or running the visual validators from source. The npm archive bundles its PNG and color libraries for offline installation. See the [visual inspection procedure](reference/e2e-visual-inspection.md) for Playwright and accessibility evidence.

The local Python router, catalog generators and release checks use Python 3.9+ and [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation).
In a virtual environment, run `python3 -m pip install 'PyYAML>=6,<7'` before `bash scripts/validate-skills.sh`.
Use a shared [skill header](https://agentskills.io/specification) with a name matching the portable directory, a description of up to 1,024 characters and optional compatibility text up to 500 characters.
Quote metadata values such as dates and booleans to keep them strings. Routing extensions remain supported.
Declare local Markdown guides as a YAML list under `submodules`. Use `[]` or omit the field when there are no guides.
Run `node bin/gen-codex-skills.mjs` to refresh both mirror layouts and `npm run check:catalog` to verify release contents.

### Catalog test coverage

- Run `npm test` from the source checkout to run `npm run check:catalog`. Install dependencies with `npm ci --ignore-scripts` first.
- Add Node and Python tests directly under `tests/` using `*.test.mjs`, `*.test.ts` or `*.test.py`. The runner discovers new files automatically.
- Use Node 24, Git, Bash, Python 3 with PyYAML, Ruby, TypeScript and ripgrep. Linux runs the atomic checkout exchange tests. Other hosts report skips.
- Run `check:governed-handoff`, `check:mcp-catalog`, `check:release-probe` and `context:verify` separately with `npm run` for their specialized checks.
- Keep exceptions in `tests/run-catalog.mjs` paired with their npm commands. Missing files and stale command references fail the check.

### Prompt verification

- Run `npm run check:hydration` from the source checkout for the offline prompt, routing and orchestration tests. The catalog check includes this command.
- Use Node 24, Python 3 with PyYAML and ripgrep for full coverage. The tests use temporary projects and local provider fixtures.
- Run `npm run check:governed-handoff` with Bun on PATH to exercise the wrapper’s host handoff. The fixture stops before any provider call.

## Generated API clients

Run `npm run test:forge` with TypeScript and PyYAML installed. The suite compiles the eight standalone client snapshots, checks each exported model alias, and sends every method through a local Fetch mock.
Each service guide links to a searchable operation index. The index matches the local snapshot. Compare the relevant entry with the current vendor documentation before integrating.

- To regenerate, run `node bin/forge-skill-from-openapi.mjs <openapi-3-file> <empty-directory> --name <service>`. Review differences before replacing existing files.
- The common template lives in `forge-templates/client.ts.tpl`. Each client ships independently with its adjacent types. Supply an absolute base URL when the spec lacks one, including for PostHog.
- The inventory in `fixtures/forge-client-inventory.json` records the method count, SHA-256 of ordered method names, verbs, path parameters and URL expressions, then the alias count and SHA-256 of ordered alias names. Review changes to these contracts against a versioned source.
- Follow the [Square replay instructions](skills/square/SKILL.md#source) to verify both files against the pinned May 2026 specification.
- Vendor schemas are external. Offline checks cover local declarations, serialization and decoding. Authentication, streaming, custom parameter styles and live service availability require separate verification.

## Plugin diagnostics

Run `node bin/doctor.mjs` from the plugin checkout. Use `--json` for one report with seven checks or `--quiet` for exit status alone.
JSON takes precedence when both flags are present. Exit codes are 0 for success, 1 for failed checks and 2 for invalid arguments.

- The doctor checks shipped hook files and user settings separately. Project overrides, managed policies and live activation require verification in Claude Code.
- The update check expects a successful local `~/.claude/.last-update-result.json` receipt with an ISO timestamp and time zone in `timestamp` or `updatedAt`. Missing evidence fails this check.
- Update and index receipts expire after seven days. The index check compares SQLite metadata and routing rows with the source. To refresh the index explicitly, run `python3 bin/skill-router.py sync-metadata`.
- Disk totals count regular file bytes and exclude symlinks. Packaged installs skip Git status. Skips appear separately from passes in JSON.
- The doctor leaves the installation untouched. Run `npm run check:catalog` in the source checkout to test the shipped commands in a temporary npm consumer.

## MCP inventory checks

From a source checkout, run `npm ci --ignore-scripts` and `npm run check:mcp-catalog`.
The static validator compares advertised inputs with local handlers, checks pruning policies and verifies `mcp-servers/_registry.json`.
A separate test exercises the generated handlers with synthetic inputs and intercepted Fetch calls. It compares methods and paths with the local operation guides and checks request encoding. Run it only on trusted source.

After an intentional change, run `npm run generate:mcp-catalog` and inspect the registry and paired server guides.
The npm distribution omits the server sources. A passing inventory check does not verify provider availability or account access.

Run `npm run check:mcp-builds` to compile all 18 servers in temporary directories using three locked dependency trees. Use `npm run check:mcp-builds -- --offline` with a populated npm cache.
The 16 generated servers share the Resend lock after manifest and lock comparison. The two custom servers use their own locks.

## Controlled release verification

From a full Git checkout run `npm run check:release-probe`. The loopback registry test serves a pinned archive, installs it in a fresh offline consumer and exercises an exported function. The commit IDs in this simulation are fixture values.
Set `THEME_TOOLS_CHECKOUT` to the path of a full theme.tools clone to verify all 56 historical task trees. Without it, the suite checks the 54 local records. Five records use later files documented in the historical evidence review in `openspec/changes/verify-historical-delivery-paths/verification.md`.
The historical Nexus SDK consumer uses a project-local peer resolution setting to preserve its archived lockfile. See the release fixtures for replay instructions.

## Task Routing

- Install PyYAML in the Python environment used by the hook. Run `node bin/check-route-health.mjs --ci` to exercise the checkout offline with temporary state.
- The DeepSeek profile allows 54,000 estimated tokens for routing, including up to 38,000 for priority-one entries and 16,000 for site recovery. The default remains 200,000. Set `EMDASH_ROUTER_BUDGET` to override either value.
- The hook lists at most 15 matches. A direct website manifest trigger prioritizes the recovery set. The route report separates selected entries, the shortlist and entries dropped by the budget.
- The local index lives in `~/.claude/data/skills.db`. Set `AGENT_SKILLS_STATE_ROOT` to isolate the data and project caches. Metadata sync drops stale vectors and uses lexical ranking offline. An explicit index rebuild refreshes vectors.

The router loads the smallest useful subset per task — never the full 151 docs. See [`_router.md`](_router.md) for the complete routing table. This plugin ships 151 reference docs across 23 skill categories.

| When you say... | Skills loaded |
|-----------------|---------------|
| "Build a new project" | 02 → 03 → 05 → 06 → 09 |
| "Add a feature" | 05 → 06 → 07 |
| "Fix CI" | 07 → 08 (especially `gh-fix-ci`) |
| "Deploy this" | 08 (+ 09 if content changed) |
| "Polish the frontend" | 09 → 10 → 11 → 12 |
| "Set up billing" | 05/auth → 06/webhooks → 13/stripe |
| "Add analytics" | 13 (+ 09/social if publishing) |
| "Brainstorm ideas" | 03 → 14 |

## Ideal Prompts

Copy-paste as-is — each routes through the skill graph to a deployed, gate-cleared product. Shorter prompt = more inference; a domain name alone is enough.

### Build a SaaS from a domain

```
Build acmebilling.dev — recurring subscription billing for indie SaaS founders. Stripe-native, Clerk auth, Inngest for retry workflows.
```

- **Skills** — 01 → 02 → 03 → 05 → 06 → 07 → 08 → 13
- **Agents** — architect (Opus) → 5 parallel build agents → deploy-verifier + seo-auditor + visual-qa
- **Gate fires** — API Key Gate checks `STRIPE_*`, `CLERK_*`, `INNGEST_*`, `CLOUDFLARE_API_KEY` (global) before any scaffold
- **Output** — live Worker on `acmebilling.dev` with checkout, dashboard, webhook handler, Sentry + PostHog + GA4 wired

### Rebuild an existing site

```
Rebuild brianzalewski.com — pull current site from Wayback if dead, keep every page, modernize design, ship to CF Workers.
```

- **Skills** — 01 → 02 → 09 (brand extraction) → 15 (full corpus + media+video extraction + grammar audit) → 07 → 08
- **Agents** — architect → content-writer + visual-qa + seo-auditor
- **Gate** — every original URL = 200 or 301; logo retention; theme match; favicon set via real-favicongenerator

### Spin up a portfolio from one line

```
Make me a portfolio site at brian.dev — I'm a principal engineer, AI builder, Megabyte Labs founder.
```

- **Skills** — 01 → 02 (founder inference) → 09 → 10 → 11 → 12 → 14 (auto-suggests project tiles + impact stats) → 07 → 08
- **Optional pairing** — if a flagship SaaS exists, portfolio links to it as primary work
- **Output** — dark-first single-page with hero + work + writing + contact

### Local-business site (NAP + reviews + map)

```
Build paterson-dental.com — family dental practice in Paterson NJ, online booking, insurance verification, Spanish/English.
```

- **Skills** — 01 → 02 → 09 → 10 → 13 (local conversion patterns: phone_click, direction_click, booking_click)
- **Gate** — `GOOGLE_MAPS_API_KEY` + `GOOGLE_PLACES_API_KEY` required
- **Output** — full-width Maps embed, NAP schema.org `LocalBusiness`, OpenTable/Booksy embed, Twilio SMS booking

### Non-profit with donation flow

```
Build sjsk.org — community clothing distribution for SJSK in Newark, donor portal, impact counter, tax receipt PDFs.
```

- **Skills** — 01 → 02 → 09 → 13 (Stripe-first GiveDirectly UX)
- **Gate** — `STRIPE_*` keys
- **Output** — Donate CTA in nav, recurring + one-time, Amazon SES tax receipts, impact counters with IO+rAF roll-in

### Brainstorm before you build

```
What's the highest-ROI thing I can ship this week? Read PORTFOLIO.md, scan current projects, propose 3 ideas with confidence scores.
```

- **Skills** — 14 (idea engine) → bounded web research → self-critique filter
- **Output** — 3 evidence-backed proposals with `apa_citation` per claim, viral coefficient + AI search visibility scoring, auto-implements `confidence ≥ 0.85` aligned ideas

### Add a feature to an existing project

```
Add a magic-link auth flow to acme.dev — passwordless email via Amazon SES, Clerk session, redirect to /dashboard.
```

- **Skills** — 05 (architecture decision) → 06 (build slice) → 07 (Playwright E2E homepage-first)
- **Agents** — test-writer (failing test FIRST) → implementation → deploy-verifier

### Debug a wedged pipeline

```
projectsites.dev workflow stuck on site_id 47 for 3 hours. Diagnose, fix, retrigger.
```

- **Skills** — 08 (deploy/runtime) → 07
- **Rule loaded** — `failed-pipeline-protocol.md` (5 canonical failure modes)
- **Sequence** — detect via D1 query → diagnose root cause (CHECK constraint? timeout? OOM?) → fix → verify in isolation → mint session → retrigger via direct worker URL → background monitor

### Ship a content-driven blog at scale

```
Generate 50 programmatic SEO pages for acme.dev — integration|comparison|use-case|template|location templates, GEO-optimized, citations.
```

- **Skills** — 09 (pSEO 5 types + GEO + sourced facts via APA citations) → 06 → 07
- **Output** — 50 unique routes, no templated copy, every quantitative claim cites APA 7th source, Schema.org `Article` with `citation:CreativeWork[]`

### One-line magic

```
ghost.megabyte.space
```

- **Skills** — 01 (one-line prompt mode inference) → 02 → 05 → 09 → 10 → 11 → 12 → 07 → 08
- Domain alone routes to a complete product
- Gate fires
- Brand extracted from existing infrastructure
- Curated dark/neon aesthetic from `~/Snapchat/best/` 622-shot reference
- Logo from Ideogram
- Deployed to CF Workers

### Prompt patterns that work

| Phrase | Effect |
|--------|--------|
| `boil the lake` | Force complete-not-shortcut mode for the next decision |
| `parallel everything` | Decompose first, spawn 3-5 agents per phase |
| `skip api key gate` | Bypass key check (rare — deploys will likely 500) |
| `recommendations loop until zero` | Keep finding+fixing until no rec remains |
| `chain MCPs` | Use meta-orchestrator across 19+ services |
| `homepage-first` | Reset E2E flow to start at `/` and click through |
| `boil X, flag Y` | Do X completely; surface Y as issue |
| `make it shorter` | Reduce 40-60% (Brian's #1 most-used phrase, 670+ logged uses) |
| `the whole thing` | Never truncate — full file output |
| `Now ...` | Chain to previous task, don't reset context |

## Philosophy

- **Distribution > Technology** — The best tool nobody knows about is the worst tool. Auto-create repos for new skills. Integrate into every ecosystem. Broadcast widely.
- **Boil the Lake** — When completeness costs minutes more than a shortcut, do complete. Boil lakes, flag oceans.
- **TDD Always** — Failing test first → implement → pass. Real user flows. Homepage first. Click through UI. Never `page.goto()` for internal navigation.
- **One Person + AI = Twenty** — The barrier is gone. What remains is taste, judgment, and willingness to do the complete thing.

## Can You Make This Better?

Seriously — [open an issue](https://github.com/heymegabyte/agent-skills/issues/new?title=Improvement%20suggestion&body=I%20think%20this%20could%20be%20better%20if...) or submit a PR: more categories, sharper agent routing, missing templates, other stacks, better prompting patterns. Built something similar or stolen ideas from here? We want to hear it — the whole point is this gets better every day.

## License

Copyright (c) 2024-2026 [Brian Zalewski](https://megabyte.space) / [Megabyte Labs](https://megabyte.space). [The Rutgers License](LICENSE).

TL;DR — It's free. Use it. But if it helped you, be cool about it and [send what feels right](mailto:hey@megabyte.space). We made this and we'd like to eat.
