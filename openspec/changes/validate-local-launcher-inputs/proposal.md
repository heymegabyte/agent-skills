## Why

The local development launcher accepts evidence from JavaScript at runtime. An unsupported provider falls through to Claude arguments. A relative wrapper path resolves against the worker checkout, and string values can appear to affirm isolation.

## What Changes

- Validate the supported provider, checkout path and evidence before constructing an approved local launcher.
- Reject ambiguous worktree arguments and preserve task details as a single literal argument.
- Test actual wrapper argument delivery against disposable executables without provider access.

## Capabilities

### New Capabilities

- `validate-local-launcher-inputs` covers the local provider argument builders.

## Impact

Typed callers with complete evidence keep their existing routes. Invalid input fails before any worker invocation.
