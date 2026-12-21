## Purpose

Protect the delivery ledger from ambiguous observations, altered release scope and later mutations of caller data.

## ADDED Requirements

### Requirement: Atomic evidence reconciliation

The compiler SHALL accept at most one observation per known task and preserve the release and production applicability of the compiled scope.

#### Scenario: Ambiguous task binding

- **WHEN** a batch names an unknown task or repeats a task
- **THEN** reconciliation rejects the entire batch and preserves the prior ledger

#### Scenario: Delivery scope substitution

- **WHEN** evidence changes the applicability of a required delivery step
- **THEN** reconciliation rejects the change without claiming completion

#### Scenario: Malformed observation

- **WHEN** submitted evidence lacks required nested fields
- **THEN** reconciliation reports validation errors without evaluating completion

#### Scenario: Reusable caller inputs

- **WHEN** a caller modifies input arrays after successful compilation or reconciliation
- **THEN** the returned ledger retains the values that passed validation
