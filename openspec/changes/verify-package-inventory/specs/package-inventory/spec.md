## Purpose

Compare intended release contents with actual package inventories so missing, changed or unintended files are caught before publication.

## ADDED Requirements

### Requirement: Complete release inventory

The package checker SHALL compare required source and archive members and SHALL reject missing JSR catalog inputs.

#### Scenario: Changed archive content

- **WHEN** a required file changes without a size change
- **THEN** the validator reports the differing path

#### Scenario: Incomplete platform directory

- **WHEN** a tracked platform file is absent from a packed directory
- **THEN** the validation fails even if a sibling remains

#### Scenario: Missing JSR skill

- **WHEN** the JSR file list omits a canonical skill or reference
- **THEN** verification reports the omission before publication
