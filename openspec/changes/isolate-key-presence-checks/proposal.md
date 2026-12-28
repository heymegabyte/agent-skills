## Why

The legacy checker sources arbitrary shell files, reads an unrelated worktree and accepts empty files or empty successful broker responses. A typo in a mode silently drops requirements. Its policy also confuses presence with CLI readiness.

## What Changes

- Preserve the five mode inventories and JSON result. Check literal configuration without executing it and keep project values out of subprocesses.
- Report only source labels and key names. Warn on the four inherited billing overrides and restrict the audit log to counts.
- Reject unknown modes and remove the stale worktree and plaintext disclosure hint.

## Impact

High priority for project isolation. Requires the existing Node 24 runtime. Presence cannot prove authorization or service readiness.
