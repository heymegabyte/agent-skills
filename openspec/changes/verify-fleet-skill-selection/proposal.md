## Why

The skill endpoint replaces the entire attachment list. Mutating a borrowed array during a read can silently drop a retained key. Checking keys alone also ignores explicit version conflicts in native snapshots.

## What Changes

- Copy the reviewed selection before I/O and isolate the write payload from verification.
- Validate version evidence when present. Preserve the existing owner pin contract on older snapshots.
- Reject contradictory managed state and ambiguous bindings before reporting success.

## Impact

The local fleet planner and trusted host helper retain their public signatures. No live changes or account access.
