# Serialize overlapping durable dispatches

## Why

The planning graph rejects parallel writers to one path. Durable dispatch can receive ready briefs separately, including after a restart. Checking only task identity leaves overlapping writes possible.

## What Changes

- Apply the planning graph's path rules to active dispatches and restored state.
- Keep conflicting work pending during recovery and continue with disjoint tasks.
- Allow a path to be reused after its owner completes.

## Impact

No scheduling format or persisted field changes. The checks cover declared repository paths within one run.
