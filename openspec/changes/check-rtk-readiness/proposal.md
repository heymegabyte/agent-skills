## Why

A Playwright report with one unexpected result and no passing results can qualify the 21-test fixture. Jest can accept booleans as counts and numbers as success flags. Missing Playwright statistics can abort the whole report.

## What Changes

- Check the complete scenario totals and exact scalar types for both reporters.
- Record a failed check for malformed structured output while preserving the CLI summary.

## Impact

Only optional local Playwright and Jest qualification probes change. Runtime filtering and production agents remain untouched.
