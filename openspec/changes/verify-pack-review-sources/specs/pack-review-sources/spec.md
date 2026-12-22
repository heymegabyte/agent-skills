## Purpose

Verify the identity and contents of the sources that support pack membership decisions.

## ADDED Requirements

### Requirement: Local pack review inputs

Release validation SHALL reject linked member files, linked member directories and malformed or redirected overlap decisions.

#### Scenario: Replaced helper

- **WHEN** a helper points to another file with identical bytes
- **THEN** validation rejects the link without invoking the helper

#### Scenario: Ownership changes

- **WHEN** the current owners differ from the exact reviewed set
- **THEN** the validator reports the change on standard error even when listing files as JSON

### Requirement: Scoped platform membership

The platform checker SHALL validate the same declarations as release verification and inspect every member of the platform pack.

#### Scenario: Extra helper

- **WHEN** a command helper appears in the platform pack without an approved membership record
- **THEN** the scoped policy check reports unexpected membership
