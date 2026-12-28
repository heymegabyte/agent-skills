---
name: "typescript-ai-engineering-platform"
priority: 2
pack: "testing"
triggers:
  - "TypeScript engineering platform"
  - "shared TypeScript presets"
---

# Shared TypeScript and AI Engineering Platform

**Canonical Source:** `heymegabyte/agent-skills` (`rules/typescript-ai-engineering-platform.md`)
**Canonical Shared Package:** `@theme-tools/testing` (`./tsconfig-presets`, `./eslint-config`, `./eslint-plugin`, `./typescript-ai-platform`)

---

## 1. Workflow Routing Across the 6 Core Engineering Tasks

| Workflow | Required Shared Modules & Capabilities | Mandatory Agent Sequence |
| --- | --- | --- |
| **1. Typed implementation and schema changes** | `@theme-tools/testing/tsconfig-presets`, `@theme-tools/testing/typescript-ai-platform` (`EightBoundaryAdapters`) | Select runtime profile (`worker`, `browser`, `node`, `tooling`, `library`, `test`); separate `Input`, `ParsedOutput`, `SerializedData`, and `PersistedData`; correlate event names with payloads; use `assertNever` on discriminated unions; ban explicit or inferred `any`. |
| **2. Symbol navigation and cross-package refactoring** | TypeScript Language Service (`resolveSymbolContractWithTypeScript`), Serena, `ts-morph`, `ast-grep`, `ripgrep` | Resolve declaration, signature, implementation, references, tests, exports, and affected consumers before editing; use semantic Language Service operations when symbol identity matters; preserve public exports, wire formats, and persisted keys. |
| **3. Configuration and toolchain changes** | `resolveConsumerTsconfig`, `createThemeToolsEslintFlatConfig`, `mise.toml`, `nx.json` | Import shared profiles from `@theme-tools/testing`; pass explicit `consumerRootDir` / `tsconfigRootDir` (never resolve from the shared package's installed `node_modules` directory); enforce one formatter per file type; typecheck config factories. |
| **4. Custom rules and repeatable migrations** | `@theme-tools/testing/eslint-plugin` (`createThemeToolsTypedRule`, `runThemeToolsRuleTester`), Semgrep, `ast-grep`, Conftest | Encode recurring defects into typed ESLint rules, Semgrep taint rules (sources/sinks/sanitizers/propagators), ast-grep rewrites, or Conftest Rego policies; verify positive/negative fixtures, exact fixer output, 2nd-pass idempotence, parser validity, and comment preservation. |
| **5. Package publication and deployment preparation** | `FIFTEEN_DEPLOYMENT_OPPORTUNITIES` (`D01–D15`), `evaluateFailClosedDeploymentGates`, `generateWranglerWorkerBindingsDts` | Regenerate Workers bindings from `wrangler.jsonc` before dependent checks (`D08`); verify clean packed consumer tarballs (`D10`); bind evidence to candidate SHA-256 digests (`D13`); fail closed on findings, malformed config, missing tools, or incomplete scans. |
| **6. Runtime verification and evidence-based repair** | Vitest, Playwright (6 breakpoints), Storybook (16 states), MSW, `runDeterministicPropertyCheck`, `evaluateBoundedAutomaticRepairLoop` | Run positive and negative compile-time `tsc --noEmit` assertions, property-based shrinking checks, and browser/runtime verification; bound automatic repair loops to `<= 3` iterations and halt on state-digest oscillation. |

---

## 2. Capability-Based Tool Selection (30-Tool Catalogue)

- **Navigation & Context (1–8)**:
  - Use **TypeScript Compiler & Language Service (`1`)**, **Serena (`2`)**, **ts-morph (`5`)**, or **Sourcegraph/SCIP (`6`)** whenever type or reference identity matters.
  - Use **ast-grep (`3`)** for structural syntax search/rewrites and **ripgrep (`4`)** for fast file/text/config discovery.
  - Use **Context7 (`7`)** for version-pinned library documentation and **Repomix (`8`)** for scoped repository packaging.
- **Static Analysis & Release Checks (9–17)**:
  - Run **ESLint + typescript-eslint (`9`)**, **Semgrep (`10`)**, **Knip (`11`)**, **dependency-cruiser (`12`)**, **API Extractor (`13`)**, **actionlint (`14`)**, **zizmor (`15`)**, **Gitleaks (`16`)**, and **Trivy (`17`)** according to repository artifacts.
- **Runtime Verification (18–23)**:
  - Combine **Vitest (`18`)**, **Playwright (`19`)**, **Chrome DevTools (`20`)**, **Storybook (`21`)**, **MSW (`22`)**, and **fast-check property shrinking (`23`)**.
- **Execution & Deployment (24–30)**:
  - Orchestrate via **Nx (`24`)** and **mise (`25`)**; verify infrastructure and contracts with **OpenTofu (`26`)**, **Conftest OPA/Rego (`27`)**, **OpenSpec (`28`)**, **Wrangler (`29`)**, and **GitHub CLI (`30`)**.

---

## 3. Zero-Uninstalled-Tool & Recursive Recommendation Implementation Mandate

- **Install Missing Tools Rather Than Logging Them as Blockers**:
  - Whenever `inventory:engineering-tools` (`probeToolCapabilities`) reports any of the 30 capability tools as `not-found`, `installed-broken-dyld`, or `lazy-shim-unresolved`, **immediately install or repair the tool** (`npm install -D`, `uv tool install`, `brew`, `mise`, or `dylib` linkage repair) and codify the provisioning recipe in `heymegabyte/install.doctor`.
- **Recursive 2nd- & 3rd-Order Recommendation Execution**:
  - After Pass 1 completes, do **not** stop or merely re-run read-only checks to advance the multi-emission stop gate.
  - Span 2nd- and 3rd-order recommendations:
    1. Wire real configurations and npm verification targets for **Knip** (`knip.json`), **dependency-cruiser** (`.dependency-cruiser.cjs`), **zizmor** (`.github/workflows` security audit), **ts-morph** (semantic AST codemod verification), **API Extractor** (`.d.ts` contract rollup check), and **fast-check** (property-based shrinking suites).
    2. Retire temporary `exclude` lists in `tsconfig.tooling-verified.json` and expand `eslint.config.ts` so every owned TypeScript script and test compiles cleanly under `exactOptionalPropertyTypes: true` and `noPropertyAccessFromIndexSignature: true`.
    3. Synchronize all reusable rules, platform modules, and host provisioning scripts across `heymegabyte/agent-skills`, `heymegabyte/theme.tools`, and `heymegabyte/install.doctor`.
