## Why

The project caller generator reintroduces a 15-minute GitHub Actions schedule on every refresh. Removing that trigger at its source is a priority because existing manual-only workflows otherwise revert during upgrades.

## What Changes

Generate manual callers, document explicit one-off dispatch, and test regeneration. Keep the shared reusable workflow and repository pins intact.

## Capabilities

### New Capabilities

- `fleet-callers` defines the manual project entry point.

## Impact

Only future output of control-plane/update-callers.py changes. Existing checkouts and remote workflow settings require independent review and authorized rollout.
