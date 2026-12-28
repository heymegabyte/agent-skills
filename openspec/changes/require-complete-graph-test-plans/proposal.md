## Why

A missing test can disappear from the selected list while the remaining tests pass. A blank package script can also produce a misleading success.

## What Changes

Require every submitted test path to resolve to a workspace test file. Use the existing broader suite for incomplete plans and reject blank suite definitions.

## Impact

The graph test helper may run more fallback suites. The graph query remains advisory and the test budget stays at twelve entries.
