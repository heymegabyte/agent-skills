## Purpose

Prevent invalid documentation and learning evidence from closing behavioral tasks.

## ADDED Requirements

### Requirement: Verified completion inputs

A behavioral completion SHALL supply exactly one admissible record for each required responsibility.

#### Scenario: Conflicting evidence

- **WHEN** receipts conflict, omit a target or have invalid status or time
- **THEN** reject the entire completion before state mutation

#### Scenario: Reference without data

- **WHEN** a required reference cannot be resolved to a valid record of its own kind
- **THEN** the task remains open

#### Scenario: Replay

- **WHEN** a verified completion is retried
- **THEN** the prior completion remains reusable without launching another worker
