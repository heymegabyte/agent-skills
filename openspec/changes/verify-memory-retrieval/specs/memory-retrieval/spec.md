## Purpose

Preserve source facts through repeated memory maintenance and rank equivalent search terms consistently.

## ADDED Requirements

### Requirement: Preserve stored evidence

The CLI SHALL restrict mutations to valid records in L1 through L3 and retain full source text during maintenance.

#### Scenario: Decay runs twice

- **WHEN** maintenance repeats without new evidence
- **THEN** the update timestamp stays fixed and confidence cannot rebound

#### Scenario: Episodes age out

- **WHEN** the archive does not exist
- **THEN** decay creates it before moving expired records

#### Scenario: Repeated consolidation

- **WHEN** an unchanged cluster is processed again
- **THEN** the cycle reports no new summary and retains complete original facts

### Requirement: Rank distinct normalized matches

Retrieval SHALL rank canonically equivalent terms equally and respect explicit limits.

#### Scenario: Repeated query token

- **WHEN** a query repeats one term
- **THEN** its ranking matches the same query with distinct terms
