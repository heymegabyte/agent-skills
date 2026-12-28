## Purpose

Verify the intended D1 mutation independently of aggregate write counts so triggered changes cannot mask a stale or unauthorized operation.

## ADDED Requirements

### Requirement: Distinguish operation success from aggregate writes

Database guidance SHALL use an operation-specific receipt when D1 mutation metadata may include dependent writes.

#### Scenario: A trigger writes additional rows

- **WHEN** a conditional operation updates its target and a trigger modifies related rows
- **THEN** the test verifies the successful receipt and both writes
- **AND** a stale or unauthorized attempt reports failure and commits no dependent writes
