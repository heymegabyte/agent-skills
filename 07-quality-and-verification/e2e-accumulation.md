---
name: "E2E Test Accumulation"
version: "2.1.0"
updated: "2026-12-14"
description: "Grow isolated Playwright journeys and verify required project and scenario pairs against actual test outcomes."
---

# E2E accumulation

## Keep journeys independent

- Start each user journey at the homepage and follow visible controls. Give direct entry, refresh and deep links separate cases.
- Keep one coherent outcome per test in `e2e/journeys/<feature>.spec.ts`. Use helpers for setup and accessible locators. A new browser context isolates client state. Allocate separate synthetic records for parallel writers.
- Preserve regression coverage as the product changes. Record retirement decisions for removed features. A skipped case leaves a gap until the approved plan changes.
- Review proposed automated repairs against the original expected outcome. Keep a negative fixture showing the assertion still detects the regression.

## Define the required matrix independently

Record the journey, edge condition, failure recovery and mobile behavior in the owning specification. Use unique, stable test titles per project. Save this reporter as `coverage.mjs` next to the config. Replace the sample titles with the approved plan before use.

```js
const plan = ['desktop', 'mobile'].flatMap(project =>
  ['save', 'empty', 'retry'].map(title => [project, title]));

export function verify(required, cases) {
  if (!required.length) throw Error('Empty journey plan');
  const keys = new Set();
  for (const pair of required) {
    if (!Array.isArray(pair) || pair.length !== 2 ||
        !pair.every(x => typeof x === 'string' && x.trim())) throw Error('Invalid pair');
    const key = JSON.stringify(pair);
    if (keys.has(key)) throw Error('Duplicate requirement ' + key);
    keys.add(key);
  }
  const seen = new Set();
  for (const item of cases) {
    const key = JSON.stringify([item.parent.project()?.name, item.title]);
    if (!keys.has(key)) continue;
    if (seen.has(key)) throw Error('Duplicate case ' + key);
    if (item.expectedStatus !== 'passed' || item.outcome() !== 'expected' ||
        item.results.length !== 1 || item.results[0].status !== 'passed') {
      throw Error('No clean pass ' + key);
    }
    seen.add(key);
  }
  for (const key of keys) if (!seen.has(key)) throw Error('Missing case ' + key);
}

export default class Coverage {
  onBegin(config, suite) { this.suite = suite; }
  onEnd(result) {
    if (result.status !== 'passed') return;
    try {
      verify(plan, this.suite.allTests());
    } catch (error) {
      console.error(error.message);
      return { status: 'failed' };
    }
  }
}
```

The reporter checks a required subset. Unlisted tests still follow runner policy. Use it on the complete run or a merged report with unique project names. A filtered run cannot certify missing pairs.

## Configure the runner

```js
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/journeys',
  fullyParallel: true,
  workers: 4,
  timeout: 30000,
  retries: 1,
  failOnFlakyTests: true,
  forbidOnly: true,
  reporter: [['list'], ['./coverage.mjs']],
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
```

These are example projects. Keep the full six-width release matrix and required browser engines in the consumer’s config. Record the runner version, revision, fixture and trace for each failed outcome.

## Budget elapsed time

Ten 30-second cases on four workers require at least three waves when all take 30 seconds. Two projects double the case count. Include setup, worker restarts, retries and teardown in capacity planning. Tune concurrency against measured resource limits. Inspect the slowest case before changing its timeout.
