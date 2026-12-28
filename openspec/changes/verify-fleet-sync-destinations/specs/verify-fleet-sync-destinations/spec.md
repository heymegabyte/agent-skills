## Purpose

Keep local fleet checkout data and staged transfers intact when a destination cannot safely accept the selected revision.

## ADDED Requirements

### Requirement: Validate before promotion

Fleet activation and retention SHALL reject ambiguous inputs before moving a staged checkout.

#### Scenario: Occupied installation path

- **WHEN** the installation path already contains a file, directory or symbolic link
- **THEN** fresh activation fails with the installation and staged checkout intact

#### Scenario: Invalid stage

- **WHEN** the stage name is outside the generated format or the checkout uses shared Git metadata
- **THEN** promotion fails and the stage remains available for inspection
