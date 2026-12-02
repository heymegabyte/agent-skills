## Why

The fleet needs evidence routing that reduces context while preserving source fidelity, command semantics, and reproducible handoffs.

## What Changes

Pin and verify CBM and Context Mode using existing provisioning and native profile integrations. Extend the qualified RTK owner only where needed.

## Capabilities

### New Capabilities

- `qualify-local-context-tooling`

## Impact

Dependencies: define-context-routing-contract.

Verification: Documentation and release checks, real schemas, TS/JS/Bash coverage, scope freshness, hook collision checks and reversible per-profile activation.
