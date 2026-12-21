## Why

The setup instructions reference missing files and propose broad shell permissions. Diagnostics still advertise legacy credentials. Recovery guidance can mistake a temporary host or an older deployment for verified production recovery.

## What Changes

- Align the portable command bundle and setup documentation with the files shipped here.
- Report scoped credential presence separately from authenticated deployment evidence.
- Keep fast changes, production checks and rollback subject to the same verification contract.

## Capabilities

### New Capabilities

- `verify-portable-release-setup` defines reproducible setup checks and release evidence for the vendored CLI.

## Impact

The doctor environment object replaces legacy pair indicators with account and scoped token presence. Consumers should check the CLI version before reading these fields. No provider calls or production changes.
