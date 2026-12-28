## Why

A provider can change a research request during dispatch. Blank evidence, stale digests, unavailable reviewers and duplicate dissent keys can yield incorrect readiness or convergence.

## What Changes

- Snapshot research inputs and validate submitted evidence, provider responses and review assignments.
- Preserve prior rounds and identify dissent with unambiguous topic and position pairs.
- Check capability limits and reviewer availability with isolated regressions.

## Impact

The deliberation module and its offline tests change. The orchestrator consumes the existing receipt types.
