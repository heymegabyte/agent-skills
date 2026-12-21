## Purpose

Preview fleet configuration offline, apply reviewed changes to the intended agents and verify the result while preserving operator settings.

## ADDED Requirements

### Requirement: Bounded reconciliation

Fleet sync SHALL keep user-owned state intact and report failures without dumping configuration.

#### Scenario: Dry run

- **WHEN** a caller imports the command, requests help, previews changes or supplies an invalid option
- **THEN** no configuration writes, telemetry rotation or external processes occur

#### Scenario: Existing workspace

- **WHEN** a workspace already contains operator instructions or an existing catalog entry
- **THEN** sync preserves those bytes and creates only absent defaults

#### Scenario: Invalid settings

- **WHEN** a settings file cannot be parsed
- **THEN** the command reports a nonzero result without including the file contents
