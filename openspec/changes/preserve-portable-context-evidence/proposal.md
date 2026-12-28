## Why

The fleet needs evidence routing that reduces context while preserving source fidelity, command semantics, and reproducible handoffs.

## What Changes

Extend existing typed handoff and evidence records with an expiring manifest tied to repository and worktree identity.

## Capabilities

### New Capabilities

- `preserve-portable-context-evidence`

## Impact

Dependencies: define-context-routing-contract, qualify-local-context-tooling.

Verification: Schema contracts, dirty fingerprint and changed-dependency invalidation, real compaction and cross-worker retrieval.
