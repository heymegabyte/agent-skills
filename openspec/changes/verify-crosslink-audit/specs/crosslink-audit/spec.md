## Purpose

Find visible crosslinks that cannot resolve inside the catalog and give authors precise locations for repairs.

## ADDED Requirements

### Requirement: Complete crosslink reports

The audit SHALL report visible wiki targets in rules, commands and numbered skill entry files, using one-based lines, repository-relative paths and full output.

#### Scenario: Fenced and inline examples

- **WHEN** documentation contains a mix of fenced code, inline code, escaped examples and visible links
- **THEN** only the visible links contribute to counts and findings

#### Scenario: Missing targets

- **WHEN** a target has no matching catalog entry or points outside the repository
- **THEN** the report includes each occurrence and CI fails with status 1

#### Scenario: Operational error

- **WHEN** the source inventory is empty or flags are invalid
- **THEN** the command fails with status 2 without a success report
