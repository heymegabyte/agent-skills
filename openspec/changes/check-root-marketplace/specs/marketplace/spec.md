## Purpose

Check that the local marketplace points to one valid root plugin and agrees with the metadata users receive.

## ADDED Requirements

### Requirement: Validate the local marketplace before release

The repository SHALL validate its single root entry and check agreement with the published plugin manifest.

#### Scenario: Additional root entry

- **WHEN** the marketplace includes a second entry even with a different name
- **THEN** validation rejects the array

#### Scenario: Invalid nested metadata

- **WHEN** an owner is blank, a nested field is misspelled or the source points outside the root
- **THEN** validation identifies the offending field

#### Scenario: Release profile parity

- **WHEN** the marketplace is validated
- **THEN** its name syntax follows the local plugin schema and the root entry name and description match the published plugin
