## Why

The release generator includes four skills missing from the reader index. Linked inputs and in-place writes can cross the catalog boundary. A mistyped check can trigger regeneration.

## What Changes

- Match both indexes to every release path and explain client discovery.
- Reject linked inputs and ambiguous invocations. Replace changed mirrors individually before pruning stale files.

## Impact

High priority for release maintainers. Uses the current Node and Python toolchain. No client settings or authentication changes.
