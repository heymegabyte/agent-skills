## Purpose

Make changes to declared agent authority visible before distribution and preserve meaningful diagnostic output.

## ADDED Requirements

### Requirement: Validate explicit authority

The validator SHALL reject bypass mode, malformed explicit settings and missing required role denials without printing rejected values.

#### Scenario: Reviewer loses a restriction

- **WHEN** a protected reviewer omits a required denied tool
- **THEN** validation identifies the field and exits nonzero

#### Scenario: Unrelated profile has invalid settings

- **WHEN** more than one profile contains invalid permission settings
- **THEN** validation reports each affected profile without echoing raw setting contents
