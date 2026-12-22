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
last_reviewed: 2026-12-21
superseded_by: null
---

# E2E Testing — TDD Organization + Visual Inspection

Playwright E2E doctrine: how specs are organized + run (TDD-RED-first, hermetic, parallel) and how they self-inspect (repeatable snapshot sampling + new-section AI vision + axe-on-prod). (Consolidated 2026-09-26 from e2e-tdd-organization + e2e-visual-inspection.) Numeric quality bars live in `quality-metrics`; RED-before-GREEN in `[[verification-loop]]`.

## TDD Organization

Write a Playwright scenario first for every control, field, link, endpoint, modal, shortcut and error, empty or loading state. Prove RED locally at an isolated boundary. Verify the assembled release on PROD with synthetic identities and safe effects.

### Hard rules

- Failing test FIRST. Watch fail. THEN implement. Watch pass. No exceptions.
- No feature ships without ≥1 spec. No bug fix without ≥1 regression spec.
- Enable `fullyParallel: true` for isolated tests. Budget workers across shards and browser projects against available CPU, tenant capacity and service quotas.
- Hermetic = no shared FS state, no shared D1 rows another spec writes, no order-dependent fixtures, no global singletons.

### Directory layout + naming

- Canonical `e2e/` tree: `FEATURES.md`, `COVERAGE.yml`, `playwright.config.ts` + `.prod.config.ts` + `.shard.config.ts`, `_fixtures/` (auth/seed/reset), `_helpers/` (snapshot/axe/visual), `__snapshots__/` (baselines, version-controlled), `__seen-routes__.json`, per-feature dirs (`happy-path.spec.ts` / `edge-cases.spec.ts` / `a11y.spec.ts` / `visual.spec.ts`), `_smoke/`, `_agents/`. See `reference/e2e-tdd-organization.md` for the full annotated tree + `defineConfig` scaffold.
- Spec file `<concern>.spec.ts` (single concern, <200 lines); `describe` matches filename; `test` titles imperative ("it should ___"); `data-testid` `<feature>-<element>-<action>`; page objects `<Feature>Page` in `_fixtures/` (never inline selectors).

### Hermetic spec contract (all 6, else build-fail)

1. Start at `/` and navigate via clicks or keyboard. Exercise direct entry separately for deep links.
2. Seed prerequisites through `_fixtures/` per test. Leave the outcome to the user journey.
3. Clean up only run-owned data idempotently and expire leftovers after interruption.
4. Isolate browser contexts by role and test. Keep cookies and storage private.
5. Control time in isolated tests. Wait for observable outcomes on live journeys.
6. Stub only at isolated boundaries. Route live synthetic charges and messages to approved test destinations.

### Parallel-runner config (the knob)

- `fullyParallel: true`, workers `50%` CI / `75%` local. 6 viewports: 375·390·768·1024·1280·1920. 3 browsers: Chromium·Firefox·WebKit. Sharded: `--shard=$INDEX/$TOTAL` (no config change local→distributed).

### Inventory + test-account discipline

- `e2e/FEATURES.md` (feature · dir · spec count · last-pass commit); `e2e/COVERAGE.yml` (CI fails any feature with `specs: 0`). Pre-commit warns on new component/route without a matching spec.
- In repositories with an affected browser selector, update its inventory in the same change when adding, moving, or removing a live spec. Register the exact spec path, the story or route it exercises, shared fixtures and package dependencies, and a duration estimate based on observed browser execution. Before merging to main, run the repository’s registration and affected-selection checks, such as `pnpm package:selector:test` in Theme Tools. Confirm that the spec is selected for its inputs and that the existing shard count and time limits still pass.
- Assign separate synthetic customer and crew accounts to each worker that mutates state. Keep credentials, OTPs and storage state out of Git and traces. Use ordinary UI navigation.

### Playwright Test Agents (v1.59+ MCP) + failure triage

- Check the installed Playwright version and `init-agents --help` before generating client-specific agents. Review generated tests and every proposed repair against the acceptance criteria.
- Triage each failure with its trace, request and response. Reproduce in isolation and distinguish runner, selector and product defects. Avoid replaying writes. See `reference/e2e-tdd-organization.md`.

### Done definition (the gate)

- New feature → spec written FIRST + RED → GREEN · `npm run e2e:prod` exits 0 · redacted screenshots to R2 (local `artifacts/` in dev) · axe-core 0 violations at all 6 viewports · no console errors / CSP violations / unexpected 4xx-5xx (assert intentional negatives) · new routes in `__seen-routes__.json` AND covered by the first-render gate.

### Enforcement (deterministic)

- Check whether the active client actually dispatches its TDD hook. Verify with a missing-spec fixture. Filename reminders alone cannot prove RED or coverage. Enforce discovery, execution and failure propagation in the repository runner.

### Folded from Superpowers — test-driven-development

*Adapted from [obra/Superpowers](https://github.com/obra/Superpowers) (MIT), [test-driven-development](https://github.com/obra/superpowers/blob/main/skills/test-driven-development/SKILL.md).*

- Start with a failing test. For code already written, reproduce the failure on an isolated baseline and preserve concurrent edits.
- Watch RED fail for the RIGHT reason (feature missing, not a typo/import error). A test that errors isn't RED.
- If the first run passes, verify discovery and use a negative control. Correct a defective test only with evidence. Record any pre-existing behavior.
- "Tests-after" is not TDD (biased by your impl; loses the proof the test catches the bug). Hard-to-test = hard-to-use — fix the interface (DI), don't pile on mocks.
- **Anti-patterns:** testing mock behavior · test-only methods in prod · mocking without understanding the side-effect · incomplete mocks (mirror the COMPLETE real shape) · over-mocking "to be safe" · asserting implementation details (call counts) · tests as afterthought.

## Visual Inspection

### Screenshot comparisons

- Check new and changed UI and all critical paths. Sample additional steps at 30% using a stable project, test and step key independent of shard count.
- Compare in the same rendering environment. Use a pixel color threshold of 0.1 and allow at most 0.005 differing pixels as a fraction of the image. Review baseline changes explicitly.
- See the [Playwright example](../reference/e2e-visual-inspection.md) for per-worker artifacts and accessibility checks.

### Independent visual review

- Capture the real state before interaction and after each important transition. Review approved captures through the subscription launcher with Gemini first, then Codex or Claude as available. Require ≥9/10 and resolve all findings.
- Record release, viewport, theme, route, state, screenshot hash and review evidence. Refresh stale results and collect per-worker files before merging. Treat missing evidence as incomplete.

### Accessibility on the deployed release

1. Verify the deployed version, navigate normally and wait for the intended content. Exercise scrolling and reveal controls with real input.
2. Run axe on the unchanged page and on interactive states. Retain incomplete checks, inaccessible frames and all violations for follow-up.
3. Check focus order, contrast, target size, overlays, reduced motion and keyboard access independently. Keep sticky navigation in place during verification.
4. Record intermittent failures. A retry helps diagnose timing but cannot close a defect without evidence of its cause and resolution.

### Recurring real-defect classes the gate catches

Check description list grouping, contrast of meaningful text (`text-contrast`), distinct landmark labels and keyboard access to scrolling content. Verify collapsed controls leave the tab order and interactive elements remain independently operable.

### Anti-patterns

- Raising pixel thresholds to suppress a real regression, masking failed content or substituting a fixture verdict for a release review.
- Changing element positions, hiding overlays or disabling frame checks to make a scan pass.
