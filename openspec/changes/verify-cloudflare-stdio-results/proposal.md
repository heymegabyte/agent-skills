# Verify Cloudflare stdio outcomes

## Why

Empty file selections triggered full cache purges. API failures appeared successful. The posture tool reported a fixed fleet size and the generation tool returned a path instead of its output.

## What Changes

- Require an explicit purge scope and a valid named target selection.
- Allow page or cursor selection on the matching list operations.
- Distinguish API errors, local previews and completed enforcement.
- Generate Worker source and derive policy counts from sibling modules.

## Impact

Only the built-in Cloudflare adapter and its isolated tests change. The general runner and other providers retain their existing contracts.
