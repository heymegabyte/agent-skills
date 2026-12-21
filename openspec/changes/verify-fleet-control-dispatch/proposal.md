## Why

Fixed commands ignore surplus arguments. An unsupported wiki preview can therefore execute a write. A hardcoded alternate checkout can override the selected installation. Telemetry reports success even when the local journal cannot be inspected.

## What Changes

- Reject unsupported requests before dispatch, preserve help aliases and route installed adapters through the current home.
- Propagate child exit codes and label local diagnostics accurately.
- Reject unsafe or corrupt telemetry inputs and distinguish missing stores from unreadable ones.

## Capabilities

### New Capabilities

- `verify-fleet-control-dispatch` verifies command scope, installed adapter selection and local status evidence.

## Impact

Fleet CLI, local journal inspection and isolated regression tests. No live fleet actions, migration or network probes.
