## Why

The rail accepts arbitrary digest-shaped strings and unbound excerpts, trusts partial reports,
forwards the host environment and can wait forever for routing. A forged or misplaced result
can enter a readiness decision before the offline router checks the artifact.

## What Changes

- Validate authority, budgets, run identity and claim-to-source provenance before admitting results.
- Bound child processes, separate broker credentials from routing and verify router acknowledgments.
- Verify against the local producer contract and real offline router with disposable fixtures.

## Impact

High priority for research-backed decisions. Requires the full version 1 broker response including
the terminal request and evidence bundle. No paid requests, production calls or producer edits.
