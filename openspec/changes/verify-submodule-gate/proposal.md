## Why

The standalone submodule check can pass an empty inventory, skip a category missing its manifest, or accept a linked module. Callers need to distinguish a completed audit from missing input.

## What Changes

- Enumerate numbered categories before reading manifests.
- Reject invalid invocations and incomplete input without publishing a partial report.
- Report redirected submodules as drift and preserve the summary fields.

## Capabilities

### New Capabilities

- `verify-submodule-gate` covers local numbered category alignment.

## Impact

The submodule CLI and its shared Python implementation change. Other metadata modes retain their existing contracts.
