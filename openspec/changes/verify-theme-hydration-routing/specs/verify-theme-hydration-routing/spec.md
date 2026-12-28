## Purpose

Verify that shared capability decisions reflect the checked routing map and originating request.

## ADDED Requirements

### Requirement: Validate shared ownership data

The catalog schema SHALL reject missing hydration routes, malformed package identifiers, duplicate entries and blank responsibilities.

#### Scenario: A capability route disappears

- **WHEN** any route used by the reusable capability fixture is missing
- **THEN** schema validation fails at that route

#### Scenario: Reusable request

- **WHEN** hydration emits a shared owner
- **THEN** the map digest matches the file and mapped packages, consumer responsibilities and evidence match independent inputs

#### Scenario: Local composition

- **WHEN** a request explicitly limits work to product composition
- **THEN** the consumer owns the result and the decision contains no shared candidate packages
