## Why

The Worker rule describes expiring KV entries as consistent, promises race freedom and uses a trailing space in a code trigger. This can misroute requests and encourage stale authorization decisions.

## What Changes

- Route explicit Worker state questions and document the consistency required for each decision.
- Exercise the linked TypeScript samples with isolated requests and real SQLite statements.

## Capabilities

### New Capabilities

- `verify-worker-state-routing` covers routing and runnable Worker state examples.

## Impact

Changes one rule, its reference and local tests. Requires no service or deployment.
