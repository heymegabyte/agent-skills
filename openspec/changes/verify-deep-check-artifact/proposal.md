## Why

The manual clone scan uploads a reusable runner directory even after a scanner failure. Older or partial files can be mistaken for the requested baseline.

## What Changes

- Allocate a private output root and publish the current report path after validation.
- Test positive and negative paths offline with the real workflow shell and scanner wrapper.

## Capabilities

### New Capabilities

- `verify-deep-check-artifact` covers validated report selection for manual scans.

## Impact

Only the manual Deep Check workflow changes. Operators still run the same pinned wrapper locally.
