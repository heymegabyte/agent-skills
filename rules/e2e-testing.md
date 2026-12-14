---
name: "e2e-testing"
priority: 2
pack: "testing"
triggers:
  - "test"
  - "e2e"
  - "playwright"
  - "tdd"
  - "visual"
  - "screenshot"
  - "ai vision"
paths:
  - "concern:e2e-testing"
last_reviewed: 2026-12-14
superseded_by: null
---

# E2E Testing — TDD Organization + Visual Inspection

Playwright E2E doctrine: how specs are organized + run (TDD-RED-first, hermetic, parallel) and how they self-inspect (random snapshot sampling + new-section AI vision + axe-on-prod). (Consolidated 2026-09-26 from e2e-tdd-organization + e2e-visual-inspection.) Numeric quality bars live in `quality-metrics`; RED-before-GREEN in `[[verification-loop]]`.

## TDD Organization

Every clickable element / form field / nav link / API endpoint / modal / keyboard shortcut / error / empty / loading state has ≥1 Playwright E2E that runs against PROD and goes RED before any implementation. Specs shard across N parallel runners with zero coordination (flip parallelism = one flag).

### Hard rules

- Failing test FIRST. Watch fail. THEN implement. Watch pass. No exceptions.
- No feature ships without ≥1 spec. No bug fix without ≥1 regression spec.
- `fullyParallel: true` × N workers × 6 viewports × 3 browsers — every spec hermetic.
- Hermetic = no shared FS state, no shared D1 rows another spec writes, no order-dependent fixtures, no global singletons.

### Directory layout + naming

- Canonical `e2e/` tree: `FEATURES.md`, `COVERAGE.yml`, `playwright.config.ts` + `.prod.config.ts` + `.shard.config.ts`, `_fixtures/` (auth/seed/reset), `_helpers/` (snapshot/axe/visual), `__snapshots__/` (baselines, version-controlled), `__seen-routes__.json`, per-feature dirs (`happy-path.spec.ts` / `edge-cases.spec.ts` / `a11y.spec.ts` / `visual.spec.ts`), `_smoke/`, `_agents/`. See `reference/e2e-tdd-organization.md` for the full annotated tree + `defineConfig` scaffold.
- Spec file `<concern>.spec.ts` (single concern, <200 lines); `describe` matches filename; `test` titles imperative ("it should ___"); `data-testid` `<feature>-<element>-<action>`; page objects `<Feature>Page` in `_fixtures/` (never inline selectors).

### Hermetic spec contract (all 6, else build-fail)

1. Starts at `/` — navigate via clicks/keyboard, never `page.goto` for internal nav after load.
2. Seeds own data via `_fixtures/` before-each. 3. Cleans own data after-each (or txn rollback).
4. Doesn't write localStorage/IDB/cookies the next spec reads. 5. No `Date.now()`/timezone/random dependence (fixed seeds or `page.clock.install()`). 6. No live third-party network (MSW/stub).

### Parallel-runner config (the knob)

- `fullyParallel: true`, workers `50%` CI / `75%` local. 6 viewports: 375·390·768·1024·1280·1920. 3 browsers: Chromium·Firefox·WebKit. Sharded: `--shard=$INDEX/$TOTAL` (no config change local→distributed).

### Inventory + test-account discipline

- `e2e/FEATURES.md` (feature · dir · spec count · last-pass commit); `e2e/COVERAGE.yml` (CI fails any feature with `specs: 0`). Pre-commit warns on new component/route without a matching spec.
- In repositories with an affected browser selector, update its inventory in the same change when adding, moving, or removing a live spec. Register the exact spec path, the story or route it exercises, shared fixtures and package dependencies, and a duration estimate based on observed browser execution. Before merging to main, run the repository’s registration and affected-selection checks, such as `pnpm package:selector:test` in Theme Tools. Confirm that the spec is selected for its inputs and that the existing shard count and time limits still pass.
- `test@megabyte.space` (customer) / `crew-test@megabyte.space` (crew); passwords/OTPs from env, never hardcoded. Real-user navigation only (`click`/`keyboard`); bare API calls only for seed/teardown.

### Playwright Test Agents (v1.59+ MCP) + failure triage

- `npx playwright init-agents --loop=claude` once/repo. Planner/Generator/Healer scaffold + auto-repair; run Healer before manual selector rewrite after a refactor.
- Triage each red spec INDIVIDUALLY (never "all flaky" from spot-checks): re-run alone, then curl its backing API. Three outcomes — load-flake / stale selector / real bug — each a different fix. See `reference/e2e-tdd-organization.md` for the full protocol.

### Done definition (the gate)

- New feature → spec written FIRST + RED → GREEN · `npm run e2e:prod` exits 0 · screenshots to R2 (local `artifacts/` in dev) · axe-core 0 violations at all 6 viewports · no console errors / CSP violations / 4xx-5xx · new routes in `__seen-routes__.json` AND covered by the first-render gate (below).

### Enforcement (deterministic)

- **PostToolUse hook** `~/.claude/hooks/enforce-tdd-e2e.py` fires after `Write|Edit|MultiEdit` on `src/web/components/**`, `src/worker/routes/**`, `src/web/pages/**`, `apps/dashboard/src/app/features/**`; scans `e2e/` for a spec naming the edited basename; none → system-reminder. **SessionStart hook** emits the SUPREME-rules reminder. Wired in `~/.claude/settings.json`. Per `hooks > rules > skills > prompts`.

### Folded from Superpowers — test-driven-development

*Vendored from [obra/Superpowers](https://github.com/obra/Superpowers) (MIT). Full skill: `20-superpowers` → test-driven-development.*

- **Iron Law:** NO production code without a failing test first. Wrote code before the test? Delete it (don't keep as "reference", don't adapt).
- Watch RED fail for the RIGHT reason (feature missing, not a typo/import error). A test that errors isn't RED.
- Passes on first run? You're testing existing behavior — the test is wrong. GREEN = minimal code to pass (YAGNI). Fails after GREEN? Fix the CODE, never the test. REFACTOR only after green.
- "Tests-after" is not TDD (biased by your impl; loses the proof the test catches the bug). Hard-to-test = hard-to-use — fix the interface (DI), don't pile on mocks.
- **Anti-patterns:** testing mock behavior · test-only methods in prod · mocking without understanding the side-effect · incomplete mocks (mirror the COMPLETE real shape) · over-mocking "to be safe" · asserting implementation details (call counts) · tests as afterthought.

## Visual Inspection

### Screenshot comparisons

- Check new and changed UI and all critical paths. Sample additional steps at 30% using a stable project, test and step key independent of shard count.
- Compare in the same rendering environment. Use a pixel color threshold of 0.1 and allow at most 0.005 differing pixels as a fraction of the image. Review baseline changes explicitly.
- See the [Playwright example](../reference/e2e-visual-inspection.md) for per-worker artifacts and accessibility checks.

### Independent visual review

- Capture the real state before interaction and after each important transition. Review approved captures through the subscription launcher. Require ≥9/10 and resolve all findings.
- Record release, viewport, theme, route, state, screenshot hash and review evidence. Refresh stale results and collect per-worker files before merging. Treat missing evidence as incomplete.

### Accessibility on the deployed release

1. Verify the deployed version, navigate normally and wait for the intended content. Exercise scrolling and reveal controls with real input.
2. Run axe on the unchanged page and on interactive states. Retain incomplete checks, inaccessible frames and all violations for follow-up.
3. Check focus order, contrast, target size, overlays, reduced motion and keyboard access independently. Keep sticky navigation in place during verification.
4. Record intermittent failures. A retry helps diagnose timing but cannot close a defect without evidence of its cause and resolution.

### Recurring real-defect classes the gate catches

`<dl>` misuse (stray `<p>`/`<details>` in dt/dd) · decorative oversized numerals in pale tokens (<3:1) · eyebrow/label text in `*-500` on white (~4.0:1) · `landmark-unique` (dup section/aside) · `landmark-complementary-is-top-level` (nested `<aside>`) · `aria-hidden-focus` (collapsed panel still focusable → add `inert`) · `nested-interactive` (focusable inside `role="img"` svg) · `scrollable-region-focusable` (overflow wrapper needs `tabIndex=0` + `role="region"` + label). (Cross-link `text-contrast`.)

### Anti-patterns

- Raising pixel thresholds to suppress a real regression, masking failed content or substituting a fixture verdict for a release review.
- Changing element positions, hiding overlays or disabling frame checks to make a scan pass.
