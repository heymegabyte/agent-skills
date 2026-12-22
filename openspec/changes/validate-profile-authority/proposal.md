## Why

The local profile validator drops permission mode and denied tool fields. The catalog's Python tests check some profiles, but a consumer running the published validator can miss a removed denial. Monitoring guidance also conflates follow-ups with failures and prohibits checking job handles.

## What Changes

- Check explicit permission modes, denied tool lists and existing protected role restrictions in the portable validator.
- Distinguish declared policy from client enforcement and update monitoring, permission and AI security guidance.

## Capabilities

### New Capabilities

- `validate-profile-authority` defines static checks for catalog authority.

## Impact

The validator exits nonzero for unsafe declarations. No provider configuration, credentials, scheduler or runtime policy changes.
