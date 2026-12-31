---
name: "quality-and-verification"
description: "Use when checking correctness, security, accessibility or real user journeys."
metadata:
  version: "2.2.0"
  updated: "2026-12-29"
  effort: "high"
  model: "sonnet"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - accessibility-gate.md
  - adversarial-testing.md
  - agentic-security.md
  - audio-video-sync.md
  - build-breaking-rules.md
  - chrome-and-browser-workflows.md
  - completeness-verification.md
  - computer-use-automation.md
  - contract-testing.md
  - e2e-accumulation.md
  - eval-driven-development.md
  - evidence-collection.md
  - llm-evals.md
  - performance-optimization.md
  - picovoice-eagle-biometric.md
  - security-hardening.md
  - semgrep-codebase-rules.md
  - slop-detection.md
  - spec-driven-development.md
  - stagehand-ai-fallback.md
  - stagehand-ai-testing.md
  - tdd-verification.md
  - testing-matrices.md
  - typescript-engineering.md
  - ui-completeness-sweep.md
  - visual-inspection-loop.md
  - visual-regression.md
  - wcag-2-2-2026.md
priority: 2
pack: "testing"
stage: stable
triggers:
  - "test"
  - "verify"
  - "qa"
  - "lighthouse"
  - "typescript contract"
  - "semantic rename"
  - "theme-ts-references"
  - "typed lint"
  - "typed eslint rule"
  - "typescript declaration tarball"
  - "negative type assertion"
paths:
  - "*"
---

# 07 — Quality and Verification

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

For new or resumed products, apply [product outcome checks](../rules/product-outcomes.md) before accepting scope or release evidence.

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~1900 -->

Start with the smallest check that can expose a wrong result in the changed behavior. Use the levels below to choose relevant checks during development.

- For a copy edit, read it in context. For a broken save, reproduce it, fix it and confirm the result after reload.
- Expand coverage when a failure points beyond the change, shared contracts or sensitive data are at risk, or a user or project requires it.
- Repeat an optional check only when new evidence, changed inputs or suspected intermittency could affect the decision. Otherwise return to building or finish.
- For a release, satisfy all required gates and prove the outcome on the running revision. Report anything unverified.

## 5-level pyramid (bottom to top)

1. **Static** — follow the [TypeScript engineering workflow](typescript-engineering.md) for compiler checks, typed lint and contract changes.
2. **Unit** — use pinned Vitest settings. Configure a provider for browser mode when required.
3. **Playwright E2E** — reproduce the failure before the fix and assert the expected result after it.
4. **AI visual** — review one or two captures per pass until all required states and six viewports are covered.
5. **Post-deploy** — verify the serving revision and repeat critical outcomes with isolated synthetic tenants.

## 8-check quality gate (every release)

1. Typecheck the final tree using repository scripts.
2. Require clean lint, including warnings.
3. Run unit tests and applicable coverage and mutation gates.
4. Run the production journey suite at six breakpoints. Skipped requirements remain unverified.
5. Require zero axe violations, inspect incomplete checks and manually verify WCAG 2.2 AA.
6. Lighthouse Performance ≥90, Accessibility ≥95, Best Practices ≥95 and SEO ≥95.
7. AI vision QA ≥9/10 on each required review.
8. Require zero unexpected console, CSP and network failures.

Confirm a negative control fails on a wrong result. Apply `rules/verification-loop.md` on failure.

## Playwright Test Agents (project baseline v1.63+)

- Check installed `playwright init-agents --help` for supported clients before generating scaffolding.
- Review planner scenarios, generated assertions and healer edits. Reject silent skips or weakened expectations.
- Retain traces and video for failures under the project's data policy.

## Hermetic spec contract (per `rules/e2e-testing.md`)

1. Start at `/` and navigate by clicks or keyboard.
2. Seed prerequisites in per-test fixtures. Exercise the action through the UI. Verify persistence after reload.
3. Isolate browser storage and data per run, project, shard, worker and test. Clean up only owned fixtures.
4. Control clocks, timezone and random seeds. Use retrying assertions.
5. Stub third parties in hermetic tests. Production smoke uses approved synthetic operations without customer charges or messages.

## Parallel execution

- Set `fullyParallel: true` for isolated cases. Bound workers by capacity and available fixture identities.
- Use `--shard=$INDEX/$TOTAL` with one-based indices. Merge reports and confirm all shards completed.
- Configure six viewports from `_kernel/standards.md#breakpoints` across Chromium, Firefox and WebKit.

## AI visual QA

- Use seeded sampling for extra checks only. Recapture required states on the current revision.
- Follow the [visual inspection loop](visual-inspection-loop.md). Measure contrast and verify keyboard and focus behavior.

## Visual regression

- Match browser, OS, fonts and data across runs. Review baseline changes before accepting them.
- Distinguish per-pixel sensitivity from allowed changed area. Follow [visual regression](visual-regression.md) for project tolerances.

## Multi-agent testing

Use available independent reviewers for functional, accessibility, performance and visual checks. One owner applies and verifies fixes per change.
See `rules/agent-selection.md`.

## INP debugging

- INP target ≤100ms, ceiling ≤200ms. Compare the 75th percentile of page visits separately on mobile and desktop.
- Record the observation window and sample size. Report insufficient field samples as unverified.
- Correlate slow interactions with long animation frames where supported. Label soft navigation diagnostics separately.

## Console-error gate

Capture errors before navigation. Fail unexpected failures including HTTP errors. Isolate expected negative responses in dedicated cases and assert each exact outcome.

## E2E accumulation

Append independent journey specs. Keep dependent steps within a single test. Document skips for retired features with a reason and preserve regression history.

## Inventory enforcement

- Map each feature in `e2e/FEATURES.md` and `e2e/COVERAGE.yml` to executed assertions. Refresh affected selectors after moving tests.
- For compiler-assisted edits, load [contract testing](contract-testing.md) and check the saved rename preview against authored sources.

## Prompt Hydration verification handoff

Derive tests from hydrated acceptance criteria, applicable `coverageMatrix` rows, and the narrow `focusedPlan.regressionEvidence` when present. Verify unresolved assumptions and stale research as blockers rather than silently converting them into expected behavior. Bind receipts to evidence IDs and report PASS, FAIL, SKIP, BLOCKED, and UNVERIFIED distinctly. Do not duplicate hydration, provider routing, or delivery procedure here; those remain in `bin/prompt-hydrator.ts` and `rules/evidence-gated-autonomous-orchestration.md`.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use this skill's testing/telemetry packages from `config/theme-tools-skill-map.json`; canonical shared-harness procedure remains in `rules/theme-tools-skill-integration.md`.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
