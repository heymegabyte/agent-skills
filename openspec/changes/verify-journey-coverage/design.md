# Verify the required journeys

A feature list and time estimate did not establish which tests actually passed.

## Section research

### 07-quality-and-verification/e2e-accumulation.md

- Lines 1–16. Maintain outcome-focused journeys with isolation and reviewed repairs. [best](https://playwright.dev/docs/best-practices), [isolated](https://playwright.dev/docs/browser-contexts), [parallel](https://playwright.dev/docs/test-parallel), [agents](https://playwright.dev/docs/test-agents).
- Lines 17–39. Keep independent expected pairs and identify cases by project and stable title. [case](https://playwright.dev/docs/api/class-testcase), [projects](https://playwright.dev/docs/test-projects), [reporter](https://playwright.dev/docs/api/class-reporter).
- Lines 40–63. Require a single passing outcome and preserve failed runner statuses. [result](https://playwright.dev/docs/api/class-testresult), [case](https://playwright.dev/docs/api/class-testcase), [reporter](https://playwright.dev/docs/api/class-reporter), [retry](https://playwright.dev/docs/test-retries).
- Lines 64–87. Configure independent workers, budgets, retry policy and device profiles. [config](https://playwright.dev/docs/test-configuration), [parallel](https://playwright.dev/docs/test-parallel), [projects](https://playwright.dev/docs/test-projects), [timeout](https://playwright.dev/docs/test-timeouts), [emulate](https://playwright.dev/docs/emulation).
- Lines 88–90. Include projects, restarts and uneven scheduling in runtime estimates. [parallel](https://playwright.dev/docs/test-parallel), [retry](https://playwright.dev/docs/test-retries), [timeout](https://playwright.dev/docs/test-timeouts).

### tests/journey-coverage.test.mjs

- Lines 1–33. Exercise missing, duplicate, interrupted, expected-failure and flaky cases. [node](https://nodejs.org/api/test.html), [case](https://playwright.dev/docs/api/class-testcase), [result](https://playwright.dev/docs/api/class-testresult).

### tests/journey-coverage.runtime.mjs

- Lines 1–31. Run a complete project set and a filtered failure in the local Playwright CLI. [reporter](https://playwright.dev/docs/api/class-reporter), [projects](https://playwright.dev/docs/test-projects), [config](https://playwright.dev/docs/test-configuration).

## External boundary

Runner fixtures exercise scheduling and reporting. They do not claim coverage of an actual application.
