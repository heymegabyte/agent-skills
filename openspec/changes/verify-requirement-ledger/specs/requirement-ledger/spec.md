## Purpose

Require evidence for ordinary requirement closure and preserve reliable ledger state during concurrent writes and large coverage reports.

## ADDED Requirements

### Requirement: Proven closure

The CLI SHALL require a nonblank criterion and a test or golden path for closure through either command, except for explicit forced close.

#### Scenario: Combined update

- **WHEN** an update supplies valid proof and closes the requirement
- **THEN** the ledger stores the proof and closure together

#### Scenario: Uncovered update

- **WHEN** an update closes an unproven requirement
- **THEN** the CLI exits with code 1 and preserves the file

### Requirement: Reliable ledger snapshots

The CLI SHALL reject invalid coverage data and concurrent writes, and SHALL finish writing coverage output before exiting.

#### Scenario: Competing mutation

- **WHEN** another writer holds the ledger lock
- **THEN** a mutation fails without changing the ledger or removing the lock

#### Scenario: Invalid record

- **WHEN** duplicate identifiers or invalid proof fields are read
- **THEN** coverage fails with a line number and no successful verdict

#### Scenario: Large report

- **WHEN** coverage of a large uncovered ledger is piped as JSON
- **THEN** the full report remains parseable with exit code 2
