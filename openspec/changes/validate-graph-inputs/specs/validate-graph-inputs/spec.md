## Purpose

Ensure the release graph describes the actual dependencies and pack membership of numbered categories and rules.

## ADDED Requirements

### Requirement: Validate the release graph from canonical inputs

The validator SHALL resolve typed dependency lists and declared packs against source identities and preserve machine-readable failures.

#### Scenario: Invalid metadata

- **WHEN** routing metadata or a pack declaration is malformed
- **THEN** validation fails with a structured error

#### Scenario: Missing or ambiguous member

- **WHEN** a declared pack omits its owner or a helper resolves to zero or several files
- **THEN** the validator identifies the invalid membership

#### Scenario: Cycle reachable through a prefix

- **WHEN** a dependency chain enters a cycle
- **THEN** the reported chain begins and ends with the same node and excludes the prefix
