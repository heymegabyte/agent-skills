## Purpose

Keep engineering instructions consistent with available tools, authorized changes and observed verification results.

## ADDED Requirements

### Requirement: Respect engineering authority

Engineering profiles SHALL describe how to verify work and report unavailable actions within their actual role.

#### Scenario: Planning without write authority

- **WHEN** an architect reviews a change
- **THEN** it returns a design for the authorized owner using read-only tools

#### Scenario: Migration with dependent data

- **WHEN** a D1 rebuild could remove dependent rows
- **THEN** verify child data and recovery on an isolated representative database before approving execution

#### Scenario: Ambiguous reference

- **WHEN** a cleanup could alter a public or dynamically loaded entry
- **THEN** retain the entry until the owner verifies compatibility and scope

#### Scenario: Partially staged file

- **WHEN** formatting would include unrelated work
- **THEN** preserve the index and report the skipped file
