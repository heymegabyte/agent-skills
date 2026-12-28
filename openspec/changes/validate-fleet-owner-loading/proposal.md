## Why

A malformed fleet request can run a trusted module's initialization code before the CLI rejects the target. Repeated flags can replace the operator's intended values.

## What Changes

- Reject ambiguous options, unknown runtimes and malformed digest values before loading host code.
- Keep native authorization, revision checks and the existing programmatic interface.

## Impact

Only the fleet CLI and its offline tests and documentation change. Host modules remain trusted code.
