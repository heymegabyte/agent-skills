## Purpose

Keep media guidance traceable to an approved router without copying upstream code.

## ADDED Requirements

### Requirement: Enforce the reviewed source and reuse boundary

The platform check SHALL reject a receipt that changes approved source identity, enables automatic copying or drops required review steps.

#### Scenario: Plausible but unrelated router

- **WHEN** the receipt contains a different full Git object ID or router location
- **THEN** validation fails even if both IDs are well formed

#### Scenario: Copying enabled on refresh

- **WHEN** the receipt says no code is vendored but requests automatic vendoring
- **THEN** validation fails without contacting a remote service
