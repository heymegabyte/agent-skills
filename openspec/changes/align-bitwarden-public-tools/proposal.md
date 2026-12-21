## Why

Both Bitwarden packages send five item operations to undocumented Public API paths. A client can still call those names despite the operator warning.

## What Changes

- **BREAKING** Retire the five item names from discovery and dispatch in both packages.
- Preserve the 23 organization tools and refresh discovery fixtures, guides, registry and architecture map.
- Exercise cached calls offline to prove that no request leaves either handler.

## Capabilities

### New Capabilities

- `align-bitwarden-public-tools` limits both Bitwarden packages to their organization tools.

## Impact

Clients must rebuild, restart and refresh discovery. No new permissions, provider dependencies or vault services are introduced.
