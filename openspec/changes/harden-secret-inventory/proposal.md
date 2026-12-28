## Why

The inventory suggests evaluating its human-readable report in a shell. Invalid arguments can silently trigger a full inventory. Single-key checks interpolate unchecked input into patterns and paths.

## What Changes

- Reject malformed requests before lookup and refuse sourcing.
- Keep the existing priority list and lookup locations. Report only presence metadata with explicit limits.
- Exercise the CLI with synthetic homes, isolated helpers and sentinel data.

## Capabilities

### New Capabilities

- `harden-secret-inventory` defines a bounded, metadata-only configuration check.

## Impact

Bash inventory script, checkout documentation and offline tests. No new providers, credential access grants or secret exports.
