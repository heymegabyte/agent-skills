## Why

Before `3c60827b`, a repeated holder claim reported a synthetic heartbeat with no saved event. The
validator checked each supplied receipt in isolation, allowing missing claims and false
lease status after snapshot digests are recomputed. This could change recovery decisions.

## What Changes

- Return persisted evidence for an existing holder and validate time per repository.
- Replay each checkpoint's writer events against the previous snapshot before resuming.
- Verify the replay on valid histories and on contradictory snapshots with fresh checksums.

## Impact

High priority for local orchestration recovery. The run schema stays at version one.
Callers must preserve the ordered checkpoints for all lease mutations. No provider access
or production writer operations are required.
