---
name: "code-style"
priority: 2
pack: "core"
triggers:
  - "typescript runtime schema"
  - "semantic typescript rename"
  - "rename a typescript symbol"
  - "typed eslint custom rule"
  - "custom typed eslint rule"
  - "typed lint coverage"
  - "typescript project configuration"
paths:
  - "*"
last_reviewed: 2026-10-26
superseded_by: null
---

# Code Style

Use strict TypeScript, Google TypeScript style, and module settings that match the deployed runtime. Check the repository's lockfile, compiler, and effective project configuration before applying a version-specific recommendation.

## Language selection order

- **Prefer TypeScript over Python — TWO PRIMARY languages, reach for first:** **TypeScript** (all app/service/tool/CLI/verifier/test logic via Node 24 native strip-types or Bun) + **Bash** (system scripts, glue, host + CI automation, systemd/cron jobs, anything that shells out). Full order: **TS ≈ Bash > Rust > Go > Python > C# > others** — drop below the two primaries only for a concrete reason (platform · perf/systems-critical · a library only available lower · an existing codebase). SSOT + rationale: `[[brian-preferences]]` § Language preference.
- **Python is NOT a default** — only genuine ML/data/science or a library that exists *only* there. A host exporter, verifier, parser, glue script, or systemd job is **TypeScript** or **Bash**, NEVER Python for convenience.
- Queries stay **SQL**.

## TypeScript (Google TS Style)

- Keep the pinned project compiler authoritative. Evaluate native compiler upgrades against actual diagnostics, declaration emit, and semantic tooling compatibility. Enable `isolatedDeclarations` and `erasableSyntaxOnly` where the supported compiler, package contract, and runtime justify them.
- For shared compiler and lint configuration, inspect the installed theme.tools exports first. Select profiles by runtime and keep path mappings, bindings, project roots, and exceptions in the consumer. Verify effective options and a failing fixture before adopting a profile. For published profiles, test both fixtures using the package export in a disposable install. Verify that browser projects reject Node-only globals, Worker projects reject DOM-only globals, and a failing library compilation emits no files.
- Before editing a public contract, resolve the declaration, references, export and consumers from the pinned TypeScript project. Verify type and runtime behavior using [the contract verification workflow](../07-quality-and-verification/contract-testing.md).
- camelCase vars/fns · PascalCase types · CONSTANT_CASE consts.
- `interface` over `type`. Relative imports. Never `any` — use `unknown`. Never `@ts-ignore`.
- `readonly` when not reassigned. `undefined` over `null`.
- Zod = source of truth. JSDoc: intent not types. NEVER JavaScript.

### Runtime

- **Node 24 LTS** pinned `v24.16.0` (`.nvmrc` = `24`, `engines.node` = `>=24.16`, `node-version` = `24` in CI) — native TS strip-types, no ts-node/tsx/nodemon; use `node --watch` + `node --run`.
- **Bun 1.4+** for build-tool workloads (~125k req/s, 8ms cold start).
- `wrangler types` against compatibility_date + bindings (not just `@cloudflare/workers-types`).

### Lint

- Use the ESLint flat config and typescript-eslint versions supported by the installed compiler. With `@theme-tools/testing/typed-eslint-config`, use the consumer's absolute root and default Project Service for nearest-project discovery. Pass `project` and scoped `files` for tooling or tests owned by a named TSConfig. Keep any migration scope explicit and default new files to the strict profile.
- When the installed package exposes `theme-verify-source-coverage`, pass every compiler project with repeated `--project` options. It checks every tracked JavaScript and TypeScript file for compiler membership and typed lint coverage and runs ESLint. Continue running the compiler projects for type diagnostics. Record exact source exemptions and verify that an omitted file and a planted lint violation each fail the gate.
- **oxlint** pre-commit speed pass (50-100× ESLint, no formatting).
- **knip** dead code/unused deps (CI weekly). **jscpd** duplicate detection (≤1%). **dependency-cruiser** architecture rules.
- Prettier formats (`.prettierrc`). Pre-commit: `oxlint && eslint --fix && prettier --write`.
- NEVER Biome — no plugin system; breaks angular-eslint + security + drizzle plugins.
- Git hooks via **lefthook** (10× husky, parallel, Go binary).
- ESLint 10: flat-config only (eslintrc + `ESLINT_USE_FLAT_CONFIG` removed; config lookup is per-file); v9 EOL'd 2026-08-06 — needs typescript-eslint ≥8.56 + Node ≥20.19.

## Angular

- Standalone only (Angular 22). Signals stable: signal/computed/effect/linkedSignal/resource.
- HttpResource for data fetching. Zoneless stable: `provideZonelessChangeDetection`.
- Control flow: `@if`/`@for`/`@switch`/`@defer` — `ngIf`/`ngFor` deprecated v20, removed v22.
- kebab-case files. One component/file. Prefix `app-`/`lib-`. Inline template if <3 lines. `providedIn:'root'`.
- **Spartan UI** (shadcn-for-Angular) only; + Angular CDK + Floating UI primitives. NO PrimeNG/Material.
- **Angular built-in i18n** (`@angular/localize`) — not ngx-translate/Transloco.
- Apply these Angular conventions only when maintaining an existing Angular codebase. See [stack selection](stack-selector.md) for Emdash builds.

## Hono

- Inline handlers (type inference). RPC: `hc<AppType>` for client.
- **WorkerEntrypoint** + service bindings for internal Worker-to-Worker (promise pipelining, 32 MiB payload, JSRPC compat `2024-04-03`).
- `@hono/zod-validator` all bodies. `@hono/zod-openapi` for OpenAPI generation — **superseded for new OpenAPI work** by `hono-openapi` + `@asteasolutions/zod-to-openapi` (see `hono-api.md`).
- Centralized `onError()` + `notFound()`. Error shape: `{error,code?,details?}`.
- Split routes: `app.route('/path',subApp)`. KV rate-limit. Turnstile all forms. `GET /health`.
- `createFactory()` for reusable middleware chains. Method chaining: `app.use().get().post()`.

## Testing (Playwright v1.56+ agents, v1.59+ MCP interop, Vitest 5)

- TDD: failing test FIRST → implement → pass.
- Every test starts at homepage, navigates via clicks (never `page.goto()` after initial load).
- Use `page.click()`, `page.keyboard.type()`, `page.keyboard.press('Tab')`, `page.mouse` — never bare API calls for UI features.
- Test account: `test@megabyte.space` (TEST_USER_PASSWORD env). No sleeps — `waitFor`/`toBeVisible()`.
- Selectors: `data-testid`/role/text. 6 breakpoints: 375, 390, 768, 1024, 1280, 1920.
- Parallel-safe + deterministic. axe-core 0 violations. `PROD_URL` env var.
- Stagehand AI fallback when selectors break.

### Playwright Test Agents (v1.56+)

- Planner → Markdown plan · Generator → test code · Healer → auto-fix selectors.
- Init: `npx playwright init-agents --loop=claude`. v1.59+: `browser.bind()` MCP interop + `page.screencast`.
- MCP a11y tree > screenshot-based. Vitest 5: browser mode default, static test discovery, Playwright-trace links in the UI.

### E2E accumulation

- Tests NEVER deleted, only appended. `journey.spec.ts` serial + stateful — each feature adds steps.
- Never `page.goto()` for internal nav. 100% feature coverage matrix in SPEC.md.
- One-line code changes run FULL suite. Removed features: skip + comment, don't delete. See `07/e2e-accumulation`.

## CSS

- Cascade layers: `@layer reset, base, components, utilities`. Native nesting (no preprocessor).
- **Container queries** — Baseline Widely Available (2025). **`:has()`** — Baseline Newly Available (Firefox 121+, Safari 15.4+).
- `@starting-style` for enter animations. **Popover API** — Baseline Newly Available.
- **Anchor positioning** — Chrome/Edge 133+, Firefox late 2025, Safari Interop 2025; polyfill v0.7+ for Safari.
- OKLCH color; `color-mix(in oklch, ...)` for derived shades. `text-wrap: balance` headings, `pretty` body.
- **View Transitions**: same-document SPA GA Chrome+Safari 18+; cross-document MPA Chrome 126+, Safari 18+, Firefox 144 (Oct 2025) — `@view-transition { navigation: auto; }`.
- **Scroll-driven**: Chrome stable, Safari 26 (2025); Firefox unsupported — pair `prefers-reduced-motion` AND `animation-duration:1ms` fallback.
- `color-scheme: dark` on dark-first sites.

## Accessibility (WCAG 2.2 AA)

### 9 new 2.2 criteria (correct levels — commonly mislabeled)

- 2.4.11 Focus Not Obscured (Minimum) — **AA**
- 2.4.12 Focus Not Obscured (Enhanced) — AAA
- 2.4.13 Focus Appearance — AAA
- 2.5.7 Dragging Movements — **AA**
- 2.5.8 Target Size (Minimum, 24px) — **AA**
- 3.2.6 Consistent Help — A
- 3.3.7 Redundant Entry — A
- 3.3.8 Accessible Authentication (Minimum) — **AA**
- 3.3.9 Accessible Authentication (Enhanced) — AAA

- **"axe 0 violations ≠ accessible."** axe-core catches ~57% of issues by volume, ~30% of WCAG SC fully automated; auto-tests ONLY 2.5.8 of the 9 new criteria. The 6 AA-level criteria (2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8) require MANUAL review — never claim AA from a green axe run alone.
- **2.5.8 inline exemption is NARROW.** Covers `<a>` text links in running prose only. Any chip/pill/tag/badge/button with a real border OR non-transparent background is a box control — must clear 24px. A 23px bordered chip is an AA failure axe never flags. Classify by box-vs-inline (not tag). Remedy: `inline-flex min-h-[24px] items-center`.

### ADA + EU deadlines

- DOJ Title II ≥50K pop → Apr 26 2027; <50K / special districts → Apr 26 2028 (WCAG 2.1 AA).
- HHS Section 504: May 2026 for federal-fund healthcare.
- **EU EAA** live Jun 28 2025 (EN 301 549 ≈ WCAG 2.1 AA) for EU-facing e-commerce/banking/media — fines to €3M / 4% rev.
- WCAG 3.0 Working Draft Mar 3 2026 (Bronze/Silver/Gold, ~174 requirements; CR ~Q4 2027) — keep targeting 2.2 AA.

## Bash

- camelCase fns, UPPER_CASE vars. ShellCheck + shfmt. shdoc format. Cross-platform. Idempotent.
- Output: `source ~/.claude/hooks/style.sh` + `emdash_*` (gum-backed, CI-safe fallback) — NEVER raw echo. Full standard (charm ecosystem + CLI integration + enforcement hook): `terminal-styling.md`.

## Python

- Ruff (replaces black + isort + flake8). mypy for types. `pyproject.toml` all config. Poetry for deps.
- Pre-commit: `ruff check --fix && ruff format`. NEVER black + isort separately.

## Linting (all projects)

Pre-commit via **lefthook** (not husky). CI runs same checks (lint gates test).

- TS → oxlint + ESLint + Prettier · Python → Ruff + mypy · Bash → ShellCheck + shfmt
- YAML → yamllint · Docker → hadolint · GitHub Actions → actionlint
- Plus: trailing-whitespace, end-of-file-fixer, detect-secrets, check-merge-conflict, check-added-large-files.
- knip + jscpd weekly via scheduled GitHub Action.

## Issue Tracking

- Track in-repo via `.claude/issues/` or GitHub Issues.
- Never external-only tools (Plane/Linear) without code-level tracking.

## Packages

- `@hono/zod-validator`, `@hono/zod-openapi`, `hc`
- `drizzle-orm` (v1 RQBv2), `drizzle-kit`
- `@clerk/backend`, `zod`
- `@editorjs/editorjs`, `@uppy/core`, `ag-grid`, `copilotkit`
- `eslint`, `prettier`, `typescript-eslint`, `angular-eslint`, `eslint-plugin-perfectionist`, `eslint-plugin-security`
- `oxlint`, `knip`, `jscpd`, `dependency-cruiser`, `lefthook`
- `msw`, `@faker-js/faker`, `@axe-core/playwright`, `@testing-library/dom`
- `@sentry/cloudflare`, `@opentelemetry/exporter-trace-otlp-http`
- `sharp`
