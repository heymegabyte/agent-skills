## Purpose

Preserve developer state during inspection and repository preparation.

## ADDED Requirements

### Requirement: Bounded local changes

Local helpers SHALL report only observed outcomes and preserve independently managed files.

#### Scenario: Existing hook

- **WHEN** the installer encounters an independently owned hook
- **THEN** the existing hook and its target remain unchanged

#### Scenario: Version inspection

- **WHEN** the version check runs
- **THEN** it reads the installed version without executing an update

#### Scenario: Local cost review

- **WHEN** a Wrangler configuration declares resources
- **THEN** the report identifies configured resource counts without exposing identifiers or claiming measured charges
