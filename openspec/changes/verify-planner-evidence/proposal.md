# Verify OpenSpec planner evidence

## Why

Six isolated mutations passed the previous suite. An unapproved session, substituted documents, duplicate paths and three forms of invalid source evidence could all escape the regression checks.

## What Changes

- Check the architect response, every artifact and the host execution decision.
- Reject invalid batches, staged edits and mismatched delivery or worker receipts.
- Isolate temporary repositories from inherited Git settings and verify their committed trees.

## Impact

Only the offline planner tests and this change record are in scope. No live provider, host checkout or remote Git service is required.
