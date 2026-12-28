## Why

A replacement checkout can occupy an old pool path. Clean status and ancestry alone cannot prove ownership. Reusing or retiring that checkout could disrupt unrelated work.

## What Changes

- Bind pool records to a Git registration and preserve unverified, locked, nested and locally modified checkouts.
- Validate state before mutations, avoid predictable temporary files and ignore machine-local metadata.
- Exercise the existing CLI and repository-wide allocation lock in disposable repositories.

## Capabilities

### New Capabilities

- `protect-worktree-pool-ownership` verifies current registration before lifecycle transitions.

## Impact

Local pool manager, repository ignore entries and fixture tests. No automatic migration, branch deletion, remote writes or cleanup of existing operator worktrees.
