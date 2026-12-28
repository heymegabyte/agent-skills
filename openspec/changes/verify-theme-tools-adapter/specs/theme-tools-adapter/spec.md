## Purpose

Distinguish measured provider activity from estimates and preserve the history of both effective dates and recording dates.

## ADDED Requirements

### Requirement: Evidence-aware local tools

Local descriptors SHALL distinguish templates, estimates and ratings from measured provider state.

#### Scenario: Missing consumption

- **WHEN** a caller has no usage observation
- **THEN** the available balance remains unknown

#### Scenario: Web metrics

- **WHEN** a caller submits a metric
- **THEN** negative values fail and core metrics are distinguished from supporting metrics

### Requirement: Durable local history

The adapter SHALL retain existing facts, serialize updates across processes and allow effective time and recording time to be queried independently.

#### Scenario: Late replacement

- **WHEN** a replacement is recorded after its effective date
- **THEN** a query using earlier knowledge returns the previous version and a current query returns the replacement at its effective boundary

#### Scenario: Invalid ledger

- **WHEN** the existing ledger contains malformed records
- **THEN** ingestion reports failure and leaves the original bytes intact
