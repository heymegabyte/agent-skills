---
name: "tdd-and-verification"
version: "3.0.0"
updated: "2026-11-04"
description: "Use when applying test-driven development (TDD), adding characterization tests to legacy code, selecting affected Nx projects or verifying changes with CI, Playwright or Cloudflare Browser Run."
provenance:
  absorbed_from:
    - "obra/superpowers test-driven-development & verification-before-completion (adapted to preserve existing code and support legacy characterization)"
    - "heymegabyte/agent-skills 07-quality-and-verification & @theme-tools/testing"
---

<!-- budget: ~4200 -->

# TDD & Verification Discipline (`F01.01–F15.30`)

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

This skill governs test selection, Red-Green-Refactor execution, legacy characterization, selective CI within a 300-second budget, parallel remote Chromium verification via Cloudflare Browser Run, and honest completion reporting across all 15 testing families (`F01–F15`, 450 obligations).

## 1. Core Operating Rules (Non-Negotiable)

1. **Behavioral Oracle First**: Every test must assert observable domain outcomes, persisted state transitions, HTTP/RPC contracts, accessibility semantics, or security boundaries—never private implementation details or mock call counts alone (`F01.01`, `F15.02`).
2. **Genuine Red $\to$ Green $\to$ Refactor**:
   - **New features & bug fixes**: Write the smallest automated test at the lowest convincing layer first. Run it and confirm it **fails for the expected behavioral reason** (not syntax, import, or harness errors). Write the minimal production code to pass, re-run, and refactor while keeping tests green (`F01.03`, `F15.01`).
   - **Existing untested legacy code**: Never delete working code merely to manufacture a fake test-first history. Write **characterization tests** that lock in current observable behavior first, verify they pass, then add a failing test for the new behavior or refactor safely (`F01.02`).
3. **Critical-Path Retrofit Priority**: Before expanding breadth, protect critical existing paths:
   - Authentication, session lifecycle, OAuth PKCE, Magic Links, and CSRF/Origin checks (`F08.01–F08.08`).
   - Multi-tenant and 6-role RBAC authorization (`owner`, `publisher`, `editor`, `author`, `reviewer`, `viewer`), including negative tests proving unauthorized mutations fail closed (`403`) (`F08.01–F08.04`).
   - Durable state transitions, immutable revision pointers, optimistic concurrency (`baseRevisionId`), and automatic rollback on post-publish smoke failure (`F09.01`, `F11.23`).
   - Consequential external side effects, idempotency keys, outbox/webhook replay safety, America/New_York DST slot scheduling, and integer micro-USD budget caps (`F01.10`, `F03.15`, `F09.03–F09.04`).
   - Shared UI tokens, 15 OKLCH themes, WCAG 2.2 AA contrast, Storybook component states, and code-split Plate/Slate authoring (`F02.01`, `F02.19`, `F06.12`).

## 2. Layer Selection Decision Matrix

Always choose the **lowest layer that provides convincing fidelity**, paired with a small set of real-browser critical journeys:

| Change Type | Primary Layer | Secondary / Sentinel Layer | Cacheable in CI? |
|---|---|---|---|
| Pure domain rule, parser, validator, cost math, DST slot calculation | `unit` / `property` (Vitest) | Contract schema check | Yes (deterministic inputs) |
| Shared UI component, Plate/Slate block, theme token, keyboard/focus state | `component_storybook` + `accessibility` | Affected Storybook + Showcase E2E | Build/unit yes; live browser no |
| Worker route, API handler, auth/RBAC guard, DataForSEO client, SSRF guard | `worker_integration` + `contract` + `security` | Critical browser smoke | Unit/contract yes; live probe no |
| Queue consumer, cron scheduler, retry/backoff, checkpoint recovery | `resilience_chaos` + `unit` (injected clock) | Idempotency replay test | Deterministic fixtures only |
| User-visible route, checkout/publish flow, preview deployment | `e2e_browser` (Cloudflare Browser Run / Playwright) | Post-deploy console/CSP/axe gate | **Never** (fresh execution required) |

## 3. Nx Selective Execution & Uncertainty Fallbacks (`@theme-tools/testing/nx-selector`)

Use `computeAffectedSelectionManifest` (`packages/testing/src/nx-selector.ts`) and `nx.json` to select tasks within the 300-second CI budget:

- **Deterministic cacheable tasks** (`validate`, `typecheck`, `test`, `build`): May reuse verified artifact/task cache only when the full task hash and configured `namedInputs` (`production`, `default`, `testingDiscipline`, `sharedGlobals`) match.
- **Live browser specs** (`test:e2e`, `e2e:prod`): Marked `cacheable: false` and `freshExecutionRequired: true`.
- **Mandatory Conservative Fallbacks**: Expand selection and verify the resulting manifest to the full deterministic suite + all critical browser sentinels whenever:
  1. `baselineValidInGitHistory === false` or the git base SHA is missing/shallow (`F15.14`).
  2. `impactMapFresh === false` or dynamic imports/routing changes have unmapped blast radius (`F15.13`).
  3. Global harness files (`pnpm-lock.yaml`, `tsconfig.base.json`, `nx.json`, `playwright.config.ts`, `.github/workflows/`, `packages/testing/`) are modified.

## 4. Five-Minute (300-Second) Required CI Gate (`@theme-tools/testing/ci-gate`)

Run the required gate locally or on an approved runner independent of GitHub Actions. Enforce the **300-second** wall-clock budget across all phases.

- **`0–30s` (`selection_and_restore`)**: Checkout, pnpm store restore, baseline verification, `computeAffectedSelectionManifest`, and duration-balanced shard partitioning (`partitionSelectedSpecsAcrossShards`).
- **`30–120s` (`deterministic_and_build`)**: Parallel static/typecheck, unit/property/contract suites, 15-theme contrast validation, and static preview builds (`apps/web`, `apps/ui`).
- **`120–270s` (`remote_browser_and_smoke`)**: Sharded Playwright E2E journeys over Cloudflare Browser Run CDP against the verified preview artifact.
- **`270–300s` (`reconciliation_and_teardown`)**: Use `reconcileDeploymentGate` to audit expected tasks and shards. Require `discoveredTestCount > 0` for test runs. Check `QuarantineRegistry` for expired or unreplaced critical-path quarantines and collect independent teardown evidence. Reserve cleanup time even on failure.

**Fail-Closed Gate Rules**

- Missing, cancelled or timed-out required work fails the gate. Reject empty test shards and zero-test suites (`F15.03–F15.04`, `F15.25`).
- Passing on retry is classified as `flaky_passed_on_retry` with the first-failure message/trace preserved (`F15.05`).
- Keep the full Playwright JSON report, including setup and teardown errors. Use `collectPlaywrightExecutionEvidence` from the qualified `@theme-tools/testing/ci-gate` export. Map reporter paths to the repository-relative paths in the manifest. Pass `runErrors` to shard reconciliation and preserve the runner's exit result. A skipped-only or interrupted-only spec supplies no completed execution evidence.

## 5. Cloudflare Browser Run Parallel CDP Rules (`@theme-tools/testing/browser-run`)

1. **Connect securely**. Use `buildBrowserRunCdpConfig` with bearer authentication in headers. Apply `redactBrowserRunDiagnostics` to text. Inspect traces, screenshots and reports separately before sharing. Withhold unsafe artifacts.
2. **Budget across workers**. Check the account’s [current limits](https://developers.cloudflare.com/browser-rendering/platform/limits/) and remaining capacity. Split launch and concurrency budgets across all runners or enforce them centrally. Each `BrowserRunPoolCoordinator` tracks only its own sessions. On HTTP 429 honor Retry-After when supplied, bound retries and stop before the shared deadline including cleanup.
3. **Isolate tests**. Reuse a Chromium session per worker where supported. `allocateIsolatedContext` records an ID. Use a fresh Playwright context fixture or call `browser.newContext()` per test and isolate backend data. Verify that cookies from one test are absent in the next.
4. **Release resources**. Close owned contexts and remote sessions in `finally` even after test failure. Pair `withWorkerSession` bookkeeping with actual provider cleanup and verify release independently. Preserve both test and teardown errors.
5. **Bind results to the target**. Reject unexposed localhost URLs for remote workers. Check the expected host and use `verifyPreviewDeploymentIdentity` for `x-deployment-id` and `x-commit-sha` before assertions. Repeat identity and critical journey checks on the live target after authorized promotion. A preview result covers only the preview.

## 6. Anti-Gaming & Honest Verification Reporting (`@theme-tools/testing/skill-eval-harness`)

Bind each result to its revision, environment, obligation, shard and attempt (`F15.23`). Treat pilot rows as historical. Before claiming completion, run `detectAssertionWeakeningOrFalseGreen` and report:

- Exact commands executed, exit codes, durations, and test counts by layer.
- Explicit separation between **`freshly_executed`**, **`reused_cached_evidence`**, and **`flaky_passed_on_retry`**.
- Explicit disclosure of any skipped targets, `not_applicable` rationales, or missing external credentials. Never claim a live provider or remote browser ran when only local/cached fixtures executed.

## 7. Referenced 15 Testing Family Guides (`F01–F15`, 450 Recommendations)

Load only the family reference(s) matching your current task:

- [F01: Unit and business behavior (`F01.01–F01.30`)](references/f01-unit-and-business-behavior.md)
- [F02: Components and interactions (`F02.01–F02.30`)](references/f02-components-and-interactions.md)
- [F03: Integration and contracts (`F03.01–F03.30`)](references/f03-integration-and-contracts.md)
- [F04: System and end-to-end journeys (`F04.01–F04.30`)](references/f04-system-and-e2e-journeys.md)
- [F05: Visual regression and compatibility (`F05.01–F05.30`)](references/f05-visual-regression-and-compatibility.md)
- [F06: Accessibility and usability (`F06.01–F06.30`)](references/f06-accessibility-and-usability.md)
- [F07: Generated and adversarial inputs (`F07.01–F07.30`)](references/f07-generated-and-adversarial-inputs.md)
- [F08: Security and privacy (`F08.01–F08.30`)](references/f08-security-and-privacy.md)
- [F09: Data correctness and distributed behavior (`F09.01–F09.30`)](references/f09-data-correctness-and-distributed-behavior.md)
- [F10: Performance, capacity, and cost (`F10.01–F10.30`)](references/f10-performance-capacity-and-cost.md)
- [F11: Resilience, failure handling, and recovery (`F11.01–F11.30`)](references/f11-resilience-failure-handling-and-recovery.md)
- [F12: Deployment, platform, packaging, and infrastructure (`F12.01–F12.30`)](references/f12-deployment-platform-packaging-and-infrastructure.md)
- [F13: AI, agent, and evaluation behavior (`F13.01–F13.30`)](references/f13-ai-agent-and-evaluation-behavior.md)
- [F14: Content, analytics, and observability (`F14.01–F14.30`)](references/f14-content-analytics-and-observability.md)
- [F15: Test suite effectiveness and testing skill quality (`F15.01–F15.30`)](references/f15-test-suite-effectiveness-and-skill-quality.md)

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
