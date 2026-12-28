## Why

Git variables inherited from a hook can select a different repository even when the host passes a directory. That puts approved artifacts, worker commits and recovery references in the wrong checkout.

## What Changes

- Verify host and worker checkout roots before accessing Git state.
- Isolate local Git children throughout allocation, publication, evidence collection, integration and recovery.
- Keep the private materialization index separate from the host index.

## Impact

Local pipeline calls must identify discoverable checkout roots. Preserve linked worktrees, caller settings and unrelated repository contents.
