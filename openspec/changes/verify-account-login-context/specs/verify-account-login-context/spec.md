## Purpose

Prevent enabling a subscription account based on credentials inherited from another provider or directory.

## ADDED Requirements

### Requirement: Verify the selected subscription slot

The helper SHALL isolate login and status in the same selected directory and enable routing only after successful Claude account verification.

#### Scenario: Inherited credentials

- **WHEN** the calling shell contains API credentials or alternative endpoint settings
- **THEN** neither authentication command inherits those overrides

#### Scenario: Invalid status

- **WHEN** verification fails or reports another authentication method or directory
- **THEN** the helper fails without enabling routing or printing status details
