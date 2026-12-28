## Purpose

Keep simultaneous publishers from losing or duplicating the first events in a new workspace journal.

## ADDED Requirements

### Requirement: Coordinate initial creation

Publishers SHALL serialize the first journal open under the checked workspace directory lock.

#### Scenario: Concurrent first use

- **WHEN** multiple processes publish into the same fresh workspace
- **THEN** each accepted event has one matching persistent record and one output banner
