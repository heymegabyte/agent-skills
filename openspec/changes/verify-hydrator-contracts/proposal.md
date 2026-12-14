## Why

A single request can yield inconsistent ownership, coverage, and handoff claims. Conflicting CLI options can redirect a write and regenerating a fixture can replace a reviewed proposal.

## What Changes

- Preserve dependency and filename identities, validate input bounds and reject duplicate options.
- Align coverage with ownership, separate inference from acceptance and carry research requirements into focused handoffs.
- Check export destinations before writing generated files. Preserve existing identical output and unrelated work.

## Impact

The change covers the prompt hydrator, its public CLI and isolated regression fixtures. No provider is launched.
