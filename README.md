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
  <code>23 categories</code> · <code>256 doctrine rules</code> · <code>55 agents</code> · <code>37 commands</code> · <code>37 platform variants</code><br/>
  <a href="https://agent.megabyte.space"><strong>Showcase Website</strong></a>
</div>

## Persistent AI fleet

Paperclip on Legion is the sole orchestrator for this portfolio.
Kasm Workspaces on Omen provides isolated desktops. Both remain eligible Coolify targets.
Keep GitHub Actions disabled and leave legacy runner definitions inactive.

Use the [fleet guide](control-plane/FLEET.md), [Legion profile](https://github.com/heymegabyte/agent-skills/blob/main/machines/legion-linux-workstation.md)
and [Omen profile](https://github.com/heymegabyte/agent-skills/blob/main/machines/omen-linux-workstation.md).
Verify login, project authority and worker eligibility before dispatch.

[OpenClaw integration skill](openclaw-integration/SKILL.md), [skills doctor](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/skills-doctor.py), [portfolio health](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/portfolio-health.py), and the [ranked optimization review: 9 of 30 ideas implemented](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/research/openclaw-optimization/_ideas.md) cover runtime integration and verification. Coding turns use [RUNTIME.md](control-plane/RUNTIME.md); the full fleet policy is for operations.

## Start here

Find the smallest relevant set of skills in the [router](_router.md). For a new product, choose a [profile](SKILL_PROFILES.md). For existing projects, open the relevant category in the table below and follow its module links. The [command directory](https://github.com/heymegabyte/agent-skills/tree/main/commands/) lists the available command templates.

### When to Use

| Building... | Skills Load | Install |
|---|---|---|
| **SaaS product** | 01-OS → 02-Brief → 05-Arch → 06-Build → 07-QA → 08-Deploy | [Claude Code plugin](#install) |
| **API / backend** | 01-OS → 05-Arch → 06-Build → 08-Deploy → 13-Observability | `npm i @heymegabyte/agent-skills` |
| **Marketing site** | 01-OS → 09-Brand → 10-Design → 11-Motion → 12-Media | `npm i @heymegabyte/agent-skills` |
| **Features on existing project** | 01-OS → 05-Arch → 06-Build → 07-QA → 24-Functional | [Claude Code plugin](#install) |
| **Just rules for your AI tool** | No skills — use a platform variant file directly | See [37 variants](#cross-platform-support-37-variants) below |

## How It Works

1. Read the active client instructions and [router](_router.md). Confirm the intended task and permitted actions.
2. Choose a skill route and the relevant references. For substantial work, assign each independent change to one owner.
3. Reproduce the failure or define the user outcome. Implement the change and verify it against the agreed checks.
4. For an authorized deployment, check the running version and the actual user journey. Record any remaining gaps.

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

Antigravity CLI uses `agy`. Run `agy --help` to inspect the installed commands. When sign-in is needed, use [`agy login`](https://antigravity.google/docs/cli/reference/). A Gemini CLI skill listing cannot confirm Antigravity authentication.

Check what the active client loads using the [instruction discovery guide](CONVENTIONS.md#project-instruction-discovery). Matching text in `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` does not guarantee identical context. Each client applies its own discovery and precedence rules.

See the [portability reference](reference/multi-harness-portability.md) for native discovery paths, duplicate names and project context. From a source checkout run `npm run check:catalog` to verify the release entries and archive.

### Shared skills for web clients

On a managed host, the existing [skill refresh](https://github.com/heymegabyte/agent-skills/blob/main/control-plane/sync-skills.py) reads the release list and adds missing links for both root and nested workflows. It preserves local overrides, including Paperclip's installed skill. Verify the selected account in a fresh session after refresh. Hosted clients have separate installation settings.

Use [Swarmlink](skills/swarmlink/SKILL.md) to coordinate Paperclip and optional Orca workers. This checkout exposes the catalog through `.agents/skills/` for Codex and Antigravity, `.claude/skills/` for Claude Code, and the plugin manifests. Start a fresh session with this revision attached. Verify one skill and one linked resource. For account-wide use follow the [Codex](skills/codex-portal/SKILL.md), [Claude](skills/claude-portal/SKILL.md) or [Google](skills/google-portal/SKILL.md) instructions. Gemini Apps needs a separate import.

Keep the [primary Cloudflare portal](skills/cloudflare-portal/SKILL.md) separate from [Composio on LiteLLM](skills/composio-mcp/SKILL.md). Credentials and approvals stay with each client. For a host without Orca see [fallback and recovery](skills/orca-coordination/SKILL.md). After changing a source skill run `npm run generate:catalog` and `node bin/sync-release-catalog.mjs --check`.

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
| 12 | [Media Orchestration](12-media-orchestration/SKILL.md) | 13 | Image/video generation, AI prompts, compression, OG previews, diagramming |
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

The [offline index](llms.txt) lists 49 canonical profiles. The repository also has six symbolic links for older names. Use the canonical files for installed packages. Model and tool availability depend on the active client.

| Task | Profile | Evidence |
| --- | --- | --- |
| Plan a change | [Architect](agents/architect.md) | Dependencies, ownership and acceptance criteria |
| Coordinate work | [Swarm dispatcher](agents/swarm-dispatcher.md) | Independent changes with one owner each |
| Check authorization | [Security reviewer](agents/security-reviewer.md) | Findings and negative tests |
| Verify user flows | [QA verification](agents/qa-verification.md) | Reproducible user journeys |
| Inspect accessibility | [Accessibility auditor](agents/accessibility-auditor.md) | Keyboard checks and accessibility findings |
| Inspect visual states | [Visual QA](agents/visual-qa.md) | Screenshots and state coverage |
| Plan media | [Media orchestrator](agents/media-orchestrator.md) | Approved assets and output requirements |
| Verify a release | [Deploy verifier](agents/deploy-verifier.md) | Release identity and live smoke checks |

## Hard Gates

Apply these project targets to website releases. Record the tested version, environment and evidence for each gate.

| Gate | Threshold | Tool |
|------|:---------:|------|
| E2E Tests | 0 failures @ 6 breakpoints | Playwright v1.63+ |
| Visual QA | ≥ 9/10 | Review rendered states with the configured visual QA provider |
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
     ├── Better Auth         Turnstile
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
| `bin/emdash-quick-lint` | Check staged content with ESLint, Ruff, ShellCheck and yamllint without applying fixes |
| `bin/emdash-secret-scan` | Check staged content with an installed `detect-secrets` and network verification disabled |
| `bin/emdash-cost-check` | Count D1, KV and R2 declarations in `wrangler.toml` across environments and link to pricing |
| `scripts/discover-secrets.sh` | Run directly for a private priority report or use `--check KEY_NAME` for a presence hint. Never source the output. See `--help` for limits. |
| `scripts/gpt4o-vision-analyze.sh` | Review a local screenshot with the Codex subscription CLI and return structured JSON |
| `scripts/validate-skills.sh` | Check skill metadata, portable directory names and local references |
| `scripts/visual-tdd-loop.sh` | Capture and review six viewport sizes. Fix and redeploy separately before retrying |

Run the staged checks from a trusted project with Python 3.9+ and the applicable tools on PATH. ESLint prefers the local project executable. Lint configuration comes from the checkout and may execute project code. The checks read changed regular files from the Git index, excluding deletions, symlinks and submodules. They never restage files.

- A zero exit reports no findings for the selected checks. Exit 1 reports findings and exit 2 signals an incomplete check. Review tool diagnostics before committing.
- The scanner writes a private temporary copy of staged files and reports counts only. Its built-in filters still apply. Investigate findings privately and rotate exposed credentials.
- Use Python 3.11+ or install `tomli` on older Python for the binding report. Counts include repeated declarations. Determine actual usage and charges from the account and plan.
- `bin/check-version.sh` reads the installed Claude version. `bin/install-hooks.sh` preserves existing hooks and custom hook paths. `bin/rotate-hook-log.sh` keeps one previous log after the active file exceeds 1 MiB.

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

Use Node 24, Python 3.9+ and PyYAML 6 in a source checkout. Run `npm ci --ignore-scripts` and `npm run check:mcp-catalog`.
The static validator compares advertised inputs with local handlers, checks pruning policies and verifies `mcp-servers/_registry.json`.
A separate test exercises the generated handlers with synthetic inputs and intercepted Fetch calls. It compares methods and paths with the local operation guides and checks request encoding. Run it only on trusted source.

After an intentional change, run `npm run generate:mcp-catalog` and inspect the registry, paired server guides and checkout map at `docs/ARCHITECTURE.md`.
If unrelated map changes block generation, review and preserve edits before running `node bin/gen-architecture-map.mjs`. Rerun generation and the read-only check.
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

The 23 skill categories contain 152 reference docs. Four named release skills include two more references. Start with [the router](_router.md) and follow its policy links for the task. The table gives the first skill paths for common requests. For example, `05/auth-and-session-management` means the Markdown guide inside category 05.

| Router task | Starting skills |
| --- | --- |
| New project | `02` → `05` → `06` → `09` → `21` |
| Build feature | `05` → `06` → `07` → `24` |
| Debug / CI failure | `07/spec-driven-development` → `08/pipeline-health-check` |
| Deploy / launch | `08` → `26` |
| Design / frontend polish | `09` → `10` → `11` → `12` → `22` |
| Billing / auth | `05/auth-and-session-management` → `05/enterprise-multi-tenancy` → `06/webhook-system` → `13/stripe-billing` |
| Growth / analytics | `13` |
| Brainstorm / ideas | `14` → `02` |

## Ideal Prompts

Give the agent a goal, the actions it may take and an observable success condition. Start with the example closest to your task. Replace example domains with ones you control.

### Build a SaaS from a domain

> Build a subscription billing dashboard for billing.example.com. Use Stripe test mode. Show that a trial account gains access after checkout and loses it after cancellation.

Use the SaaS application profile and billing route. Test duplicate webhook delivery. Configure [scoped deployment credentials](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/) only for authorized environments. Keep runtime credentials in [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

### Rebuild an existing site

> Rebuild our site from the supplied export. Keep the approved branding and document the destination of each existing URL.

Use the website rebuild route in category 15. Check the original URL inventory, final destinations, media rights and redirects. Flag missing source material.

### Spin up a portfolio from one line

> Build a portfolio from my project list and approved screenshots. Include work, writing and a contact form.

Use verified project outcomes. Leave out unsupported metrics and test contact submission without sending real mail.

### Local-business site (NAP + reviews + map)

> Build an English and Spanish dental practice site using the supplied hours, address and booking provider. Verify that visitors can get directions and start booking in both languages.

Use the local SEO route. A [Maps URL](https://developers.google.com/maps/documentation/urls/get-started) can open directions without a key. For embedded APIs, restrict credentials to the required APIs and origins.

### Non-profit with donation flow

> Demonstrate one-time and recurring donations in Stripe test mode. Show that retrying an event produces one receipt.

Follow the donation and webhook guides. Confirm the organization's receipt language, then test delivery with a controlled recipient and a verified sender.

### Brainstorm before you build

> Compare three ideas I could ship this week using the supplied portfolio. Cite evidence, assumptions and delivery risks. Stop after the recommendation.

Use the ideas route. A recommendation or confidence score grants no additional permission to build or deploy.

### Add a feature to an existing project

> Add passwordless email sign-in to the existing app. Use its identity provider. Test success, expired links, repeated use and the redirect to the dashboard.

Start with a failing test. Check the user journey from the homepage and reject untrusted redirect destinations.

### Debug a wedged pipeline

> Diagnose the stuck workflow using read-only logs. Identify the last completed step and show how to retry without duplicating its effects.

Inspect recorded step outcomes, retry policy and idempotency before recommending a replay. Keep diagnosis separate from permission to rerun a job.

### Ship a content-driven blog at scale

> Prepare integration, comparison and use-case pages from our product documentation. Show the distinct question and sources for each page.

Publish only useful, independently supported pages. Check canonical URLs, internal links and structured data against the visible content.

### One-line magic

> portfolio.example.com

Use the domain as a starting point. Check the project's existing brief, approved assets and deployment scope before choosing an implementation. A domain alone establishes neither ownership nor publication rights.

### Prompt patterns that work

| Request | Evidence to return |
| --- | --- |
| Review only | Findings with paths, impact and reproduction steps |
| Implement and verify | Changed files, regression tests and remaining gaps |
| Verify the homepage journey | Steps from the homepage, expected result and captured evidence |
| Review recursively | Scope, unresolved findings and a checkpoint after each pass |
| Prepare a release | Verified artifact, deployment requirements and rollback steps |

## Philosophy

- Start with the smallest set of instructions that covers the task. Check what the active client actually loads.
- Reproduce failures before changing behavior. Verify the resulting user journey and the failure cases.
- Keep authorization explicit for publication, external communication and operations involving real user data.
- Report what was verified, what remains unresolved and where the next reviewer can find the evidence.

## Can You Make This Better?

Seriously — [open an issue](https://github.com/heymegabyte/agent-skills/issues/new?title=Improvement%20suggestion&body=I%20think%20this%20could%20be%20better%20if...) or submit a PR: more categories, sharper agent routing, missing templates, other stacks, better prompting patterns. Built something similar or stolen ideas from here? We want to hear it — the whole point is this gets better every day.

## License

Copyright (c) 2024-2026 [Brian Zalewski](https://megabyte.space) / [Megabyte Labs](https://megabyte.space). [The Rutgers License](LICENSE).

TL;DR — It's free. Use it. But if it helped you, be cool about it and [send what feels right](mailto:hey@megabyte.space). We made this and we'd like to eat.
