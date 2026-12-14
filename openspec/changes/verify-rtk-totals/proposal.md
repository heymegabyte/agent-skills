## Why

The OpenCode collector counts measured and missing steps separately. The totals validator discarded measured tokens whenever more steps were missing than measured. Fleet records could also report more classified outputs than Bash events, and the SQLite row limit depended on text encoding.

## What Changes

- Preserve observed usage independently of missing steps in both aggregate reports.
- Reject contradictory command partitions and enforce the journal byte limit.

## Impact

Only local aggregate reporting changes. Existing schema keys and the distinction between zero and unknown remain. All checks use generated fixtures.
