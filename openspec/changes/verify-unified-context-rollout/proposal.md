## Why

The fleet needs evidence routing that reduces context while preserving source fidelity, command semantics, and reproducible handoffs.

## What Changes

Carry the prior changes through a real bounded OpenSpec canary, paired evaluation and authorized per-target rollout using existing fleet reporting.

## Capabilities

### New Capabilities

- `verify-unified-context-rollout`

## Impact

Dependencies: define-context-routing-contract, qualify-local-context-tooling, preserve-portable-context-evidence.

Verification: Host/profile matrix, paired measurements, canary with independent review, rollback, upstream maintenance and exact published revisions.

The fleet launcher owns the Claude checkpoint graph registration for bound tasks. It must validate the same workspace and durable checkpoint binding as Codex, preserve strict MCP configuration, and refuse an unbound provider fallback. Provider-backed verification follows the launcher contract tests.
