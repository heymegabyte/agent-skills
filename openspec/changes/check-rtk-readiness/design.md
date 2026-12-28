## Reporter contracts

- The [Playwright JSON reporter](https://playwright.dev/docs/test-reporters#json-reporter) exposes [statistics and top-level errors](https://github.com/microsoft/playwright/blob/main/packages/playwright/types/testReporter.d.ts#L265-L277). Require the synthetic run's 20 expected and one unexpected test, no skips, flakes or global errors, and byte preservation.
- [Jest JSON output](https://jestjs.io/docs/cli#--json) [retains the aggregate summary](https://github.com/jestjs/jest/blob/main/packages/jest-test-result/src/formatTestResults.ts#L65-L76). Check the [boolean flags and numeric totals](https://github.com/jestjs/jest/blob/main/packages/jest-test-result/src/types.ts#L47-L66) independently on both sides of every bypass comparison.
- [Python booleans subclass integers](https://docs.python.org/3/library/stdtypes.html#boolean-type-bool). Use exact types to reject false parity from interchangeable boolean and numeric values.
- Count mismatches, missing fields and invalid JSON fail the relevant case. The surrounding probe can still report other findings.

## Evidence limits

- The synthetic fixtures cover qualification logic only. They do not certify an installed RTK, Jest, Playwright, browser or workspace.
- The checks compare scenario totals. Timing, paths and the full Jest result trees vary between invocations and remain outside the parity check.
