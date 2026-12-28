## Context

The registry pairs Stripe servers by ordered names. The handler reads a process variable, uses form encoding and does not add an idempotency header.

## Decisions

- Reference the generated list and local pruning policy to avoid divergent tool names.
- Keep credentials outside client files and distinguish local tests from live authorization.
- Direct operators to reconcile uncertain writes before retrying.

## Verification

Check the package build offline, compare source names and policy, and exercise the documented read and rejected inputs with a recording transport.
