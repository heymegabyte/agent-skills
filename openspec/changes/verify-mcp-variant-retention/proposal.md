# Review paired server retention

## Why

The fleet audit proposes retiring eight base servers by directory name alone. The golden runner explicitly requires both variants. Removing either breaks the regression suite.

## What Changes

- Distinguish reviewed regression targets from unresolved archival candidates.
- Check static names, registry direction and separate suite evidence before reporting retention.
- Preserve operator review for unknown pairs and fail CI for contradictory inventory.

## Impact

This changes local audit output only. No server, client routing or installation changes.
