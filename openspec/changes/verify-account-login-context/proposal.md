## Why

The login helper clears a gateway and OAuth override during interactive login but restores both during status verification. A successful process exit alone can enable the wrong authentication context.

## What Changes

- Run both operations with the same isolated environment and account directory.
- Reject invalid selectors before contacting the CLI and verify the subscription authentication method before enabling routing.

## Capabilities

### New Capabilities

- `verify-account-login-context` covers the three Claude account slots.

## Impact

Only the interactive fleet helper and its synthetic tests change. Status output stays private.
