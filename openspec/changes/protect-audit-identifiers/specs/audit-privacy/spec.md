## Purpose

Help maintainers minimize personal data in audit records and verify the outcome of each erasure request.

## ADDED Requirements

### Requirement: Selected fields

The utility SHALL remove selected plaintext fields, reject unsupported non-null values and reject ambiguous output names without modifying the input.

#### Scenario: A selected field contains a structured value

- **WHEN** the caller selects a nested object for hashing
- **THEN** reject without returning a partially scrubbed record or disclosing the value

### Requirement: Request-specific deletion evidence

The deletion recipe SHALL require verified outcomes for all planned operations before reporting completion.

#### Scenario: An incomplete provider response

- **WHEN** one required operation has no confirmed outcome
- **THEN** the request cannot transition to complete
