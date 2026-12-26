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
last_reviewed: 2026-12-21
superseded_by: null
---

# Code Style

Use strict TypeScript, Google TypeScript style, and module settings that match the deployed runtime. Check the repository's lockfile, compiler, and effective project configuration before applying a version-specific recommendation.

## Language selection order

- Prefer TypeScript for application, service and verification logic. Use Bash for system automation.
- Keep established runtimes where platform support, existing code or specialist libraries warrant them.
- Queries stay **SQL**.
- **Infrastructure-as-code uses Pulumi in TypeScript** over Terraform/OpenTofu for new work (`[[iac-pulumi-typescript]]`); fully leverage the type system and preserve existing Terraform until a deliberate migration.

## TypeScript (Google TS Style)

- Keep the pinned project compiler authoritative. Evaluate native compiler upgrades against actual diagnostics, declaration emit, and semantic tooling compatibility. Enable `isolatedDeclarations` and `erasableSyntaxOnly` where the supported compiler, package contract, and runtime justify them.
- For shared compiler and lint configuration, inspect the installed theme.tools exports first. Select profiles by runtime and keep path mappings, bindings, project roots, and exceptions in the consumer. Verify effective options and a failing fixture before adopting a profile. For published profiles, test both fixtures using the package export in a disposable install. Verify that browser projects reject Node-only globals, Worker projects reject DOM-only globals, and a failing library compilation emits no files.
- Before editing a public contract, resolve the declaration, references, export and consumers from the pinned TypeScript project. Verify type and runtime behavior using [the contract verification workflow](../07-quality-and-verification/contract-testing.md).
- camelCase vars/fns · PascalCase types · CONSTANT_CASE consts.
- `interface` over `type`. Relative imports. Never `any` — use `unknown`. Never `@ts-ignore`.
- `readonly` when not reassigned. `undefined` over `null`.
- Validate external input with Zod. Document intent in JSDoc. Preserve existing JavaScript runtime contracts.

### Runtime

- Target the project’s Node 24 release. Native type stripping skips type checks and ignores TSConfig transforms.
- Run the compiler separately. Use explicit file extensions and type-only imports for directly executed TypeScript.
- Use Bun for supported build workloads. Generate Worker types with `wrangler types` against the deployed bindings and compatibility date.

### Lint

- Use the ESLint flat config and typescript-eslint versions supported by the installed compiler. With `@theme-tools/testing/typed-eslint-config`, use the consumer's absolute root and default Project Service for nearest-project discovery. Pass `project` and scoped `files` for tooling or tests owned by a named TSConfig. Keep any migration scope explicit and default new files to the strict profile.
- When the installed package exposes `theme-verify-source-coverage`, pass every compiler project with repeated `--project` options. It checks every tracked JavaScript and TypeScript file for compiler membership and typed lint coverage and runs ESLint. Continue running the compiler projects for type diagnostics. Record exact source exemptions and verify that an omitted file and a planted lint violation each fail the gate.
- Use oxlint for fast feedback, ESLint for project rules and Prettier for formatting. Apply fixes to intended files only.
- Check unused dependencies with knip, duplicate code with jscpd and boundaries with dependency-cruiser.
- Keep lefthook as the hook manager. Serialize fixes that touch overlapping paths.
- ESLint 10 uses flat configuration. Check per-file resolution with `--print-config` against representative paths.
- Preserve the approved toolchain and test plugin compatibility before changing compiler or lint versions.

## Angular maintenance

- For existing Angular projects, inspect the pinned release before changing templates, signals or change detection.
- Prefer supported built-in control flow and run migration checks against existing views and accessibility tests.
- Preserve existing localization contracts. For new interfaces follow [stack selection](stack-selector.md).

## Hono

- Inline handlers (type inference). RPC: `hc<AppType>` for client.
- Use `WorkerEntrypoint` with service bindings for internal RPC. Generate bindings against the target configuration.
- Validate incoming data with Zod. Check content type before parsing JSON and verify signed webhook bytes first.
- Centralized `onError()` + `notFound()`. Error shape: `{error,code?,details?}`.
- Split routes with `app.route()`. Apply approximate edge limits and verify protected forms with [server-side checks](../07-quality-and-verification/security-hardening.md).
- `createFactory()` for reusable middleware chains. Method chaining: `app.use().get().post()`.

## Testing

- Reproduce the defect first. Use isolated accounts and resettable fixtures per worker. Keep credentials private.
- Start user journeys at the homepage and navigate through visible controls. Use independent tests for deep links.
- Prefer role locators with accessible names, `locator.fill()`, `locator.click()` and retrying assertions.
- Test keyboard operation, touch and focus order. Cover 375, 390, 768, 1024, 1280 and 1920 CSS pixels.
- Run axe alongside manual checks. Use authorized synthetic tenants for production verification.

### Playwright Test Agents

- Check the pinned CLI before `npx playwright init-agents --loop=claude`. Review regenerated definitions after upgrades.
- Inspect planner coverage and generated assertions. Reproduce the original failure before accepting a healer edit.
- Reject fixes that skip a failing journey or weaken expected outcomes. Compare accessibility snapshots with rendered states.

### E2E accumulation

- Keep regression scenarios independently runnable. Preserve coverage when replacing obsolete tests.
- Record the requirement, expected result and verifying test. Run the project suite before delivery.

## CSS

- Order cascade layers explicitly. Check native nesting and container queries against supported engines.
- Verify contrast after color mixing. Keep text readable when advanced color or wrapping features are unavailable.
- Use `@supports` for progressive enhancement. Exercise keyboard, focus and fallback behavior for popovers.
- Provide fallback placement for anchored content and test both navigation modes without view transitions.
- **Scroll-driven** — show content by default. Enable motion only with timeline support and a no-preference motion setting.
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

- Use the [accessibility gate](../07-quality-and-verification/accessibility-gate.md) to verify complete journeys manually alongside automated results. The six new criteria required for AA include two Level A criteria.
- Prefer 24 × 24 CSS pixel or larger interactive areas. For undersized controls, check the [spacing test and exceptions](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). The spacing test centers a 24 CSS pixel diameter circle on each undersized target's bounding box. It must avoid other targets and their corresponding circles. A border or tag name alone cannot determine compliance.

### US and EU deadlines

See the [jurisdiction worksheet](../07-quality-and-verification/wcag-2-2-2026.md#compliance-deadlines) for DOJ Title II population thresholds, HHS Section 504 employee thresholds, EU service exemptions and official sources. Verify applicability and current national law before making claims.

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
- Run knip and jscpd through the approved verification path. Keep GitHub Actions disabled by default.

## Issue Tracking

- Track in-repo via `.claude/issues/` or GitHub Issues.
- Never external-only tools (Plane/Linear) without code-level tracking.

## Packages

- Check package names, runtime compatibility, peer dependencies and current exports against the consumer lockfile.
- Import `hc` from `hono/client`. Use the repository’s OpenAPI generator and validator.
- Use Better Auth for new applications. Preserve Clerk SDK support for existing machine authentication.
- Keep test utilities and linters in development dependencies. Verify the production install separately.
