## Why

The GitHub operator guide recommends storing a token in a machine-specific file and moving the base package. It describes an inactive limiter as implemented and relies on a temporary pruning script.

## What Changes

- Link to the generated inventory and require client naming checks.
- Describe endpoint-specific authorization and test the documented request offline.
- Separate response handling from optional audit and rate controls.

## Capabilities

### New Capabilities

- `verify-github-operator-guide` covers local GitHub server setup and verification.

## Impact

Only the outer guide changes. Server behavior, credentials and generated inventories stay unchanged.
