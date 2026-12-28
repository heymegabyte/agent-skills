## Purpose

Verify Claude plugin identity, version and component paths against the distributed catalog before packaging.

## ADDED Requirements

### Requirement: Packageable Claude plugin manifest

The repository SHALL require a named author, a normal release version, nonempty distinct component lists for skills and output styles, and canonical plugin-relative paths.

#### Scenario: Actual catalog

- **WHEN** the repository validates the distributed plugin
- **THEN** the marketplace name and package version agree and each declared skill and style has a file

#### Scenario: Invalid catalog

- **WHEN** a manifest duplicates an entry, supplies an invalid path or omits the output style list
- **THEN** validation rejects the affected field before packaging
