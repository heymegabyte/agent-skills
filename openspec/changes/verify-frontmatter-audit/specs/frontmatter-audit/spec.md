## Purpose

Fill gaps in routing metadata without replacing authored values, guessing pack ownership or partially updating an invalid catalog.

## ADDED Requirements

### Requirement: Additive routing metadata

The audit SHALL retain authored metadata and body text and add only missing routing fields.

#### Scenario: Existing custom routing

- **WHEN** a skill has a custom trigger list, paths, pack or priority
- **THEN** those values survive application and a repeated check reports no changes

#### Scenario: Missing route constraint

- **WHEN** neither the target nor the matching checkout file supplies paths
- **THEN** the audit leaves paths absent and the router uses its empty list default

### Requirement: Explicit and validated changes

The audit SHALL preflight every target before an explicit write and reject unsupported or malformed documents.

#### Scenario: Invalid later document

- **WHEN** a later document has duplicate fields or an unterminated header
- **THEN** no planned additions are written and the command exits with an error

#### Scenario: Preview

- **WHEN** the audit runs without an apply flag
- **THEN** it describes pending work while preserving every target byte

#### Scenario: Optional pack claims

- **WHEN** a target has no pack field
- **THEN** add it only for a unique owner in the target manifests and leave it absent for ambiguous or missing membership
