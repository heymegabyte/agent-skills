## Why

The guide conflates a full organization API key with a bearer token and treats five vault operations as supported by the organization API. It also recommends archiving a package used by paired regression tests.

## What Changes

- Separate advertised names from supported provider capabilities and document restricted deployment.
- Distinguish active request guards from optional audit and rate controls.
- Validate a synthetic collection request and denied inputs without accessing a vault.

## Capabilities

### New Capabilities

- `verify-bitwarden-operator-guide` covers Bitwarden operator guidance.

## Impact

The operator guide changes. Both server variants and the generated inventory remain intact.
