## ADDED Requirements

### Requirement: Migration reconciliation

D1 readiness SHALL compare the recorded migration state with the current schema before any authorized rebuild.

#### Scenario: Migration bookkeeping and table structure differ

- **WHEN** migration bookkeeping and table structure differ
- **THEN** hold the rebuild pending reconciliation and a fresh recovery point
