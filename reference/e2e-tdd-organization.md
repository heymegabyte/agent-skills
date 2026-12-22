# E2E TDD Organization — Implementation Reference

Follow [the E2E rule](../rules/e2e-testing.md). Use isolated fixtures, unique data per worker and synthetic production tenants. Never reset shared data.

---

## Directory layout (every project)

```
e2e/
├── FEATURES.md             # row-per-feature inventory
├── COVERAGE.yml            # feature→spec map (CI gate)
├── playwright.config.ts    # base (dev)
├── playwright.prod.config.ts # PROD_URL config (deploy verify)
├── playwright.shard.config.ts # distributed runners
├── _fixtures/              # shared: page objects, test data seed
│   ├── auth.ts             # signInAs(role) page-object helper
│   ├── booking.ts          # seedBooking() helper
│   ├── crew.ts             # seedCrew(coords) helper
│   └── reset-db.ts         # isolated local fixture cleanup only
├── _helpers/               # cross-cutting
│   ├── snapshot.ts         # randomSnapshot() + assertNewSection()
│   ├── axe.ts              # axe-core wrapper, 0-violations
│   ├── breadcrumbs.ts      # console+network error gate
│   └── visual.ts           # AI vision diff helper
├── __snapshots__/          # baseline images, version-controlled
│   └── <feature>/<test>/<step>.png
├── __seen-routes__.json    # routes ever visited (gates new-section)
├── <feature>/              # ONE feature per directory
│   ├── happy-path.spec.ts  # golden path
│   ├── edge-cases.spec.ts  # invalid input, empty, error
│   ├── a11y.spec.ts        # axe 0 + WCAG 2.2 manual
│   └── visual.spec.ts      # random-snapshot + new-section
├── _smoke/                 # cross-feature smoke (every deploy)
│   ├── home.spec.ts
│   ├── 301-redirects.spec.ts
│   └── critical-path.spec.ts
└── _agents/                # Playwright Test Agent specs
    ├── planner.md          # Markdown plan
    └── healer.json         # auto-fix selector recovery state
```

---

## Playwright config scaffold

```ts
import { defineConfig } from '@playwright/test';

const widths = [320, 375, 768, 1024, 1440, 1920];

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  workers: process.env.CI ? '50%' : '75%',
  reporter: [['line'], ['json', { outputFile: 'playwright-report/results.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    ...widths.map(width => ({
      name: 'chromium-' + width,
      use: { browserName: 'chromium' as const, viewport: { width, height: 900 } },
    })),
    { name: 'firefox-1280', use: { browserName: 'firefox', viewport: { width: 1280, height: 800 } } },
    { name: 'webkit-1280', use: { browserName: 'webkit', viewport: { width: 1280, height: 800 } } },
  ],
});
```

- Start the approved local app at the configured origin. From the repository root run `pnpm exec playwright test --config=e2e/playwright.config.ts --list` and reconcile discovery against the inventory before running without `--list`.
- Test touch, device profiles and actual mobile browsers separately. Width alone does not emulate a phone.
- Enable parallel execution only after isolating mutable state. Keep sensitive traces out of shared artifacts. Disable recording on credential and private flows.
- To shard, add `--shard=1/3`, `--shard=2/3` and `--shard=3/3` on separate runners. Keep outputs separate and reconcile all expected cases and statuses.

## Playwright Test Agents

Check `pnpm exec playwright init-agents --help` before selecting a supported loop. Review generated files before enabling them. The planner documents intended behavior, the generator creates tests and the healer proposes repairs. Inspect changes and rerun positive and negative controls. Reject skipped assertions or weakened coverage.

## Failure triage

1. Preserve the initial evidence and reproduce each failing case alone and under its original conditions. A passing retry does not establish the cause.
2. Compare against the expected user journey and the authorized API response. Distinguish fixture, permissions, accessibility, product and environment failures.
3. Repair the owner of the defect. Confirm selectors still represent the intended accessible interaction. Check the corrected case, adjacent cases and the complete affected matrix.

Earlier combined admin tests exposed both stale selectors and a missing D1 column. Investigate each distinct failure before classifying a batch.
