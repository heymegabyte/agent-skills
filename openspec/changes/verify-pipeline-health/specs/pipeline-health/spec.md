## Purpose

Help operators distinguish stalled jobs from missing, malformed or future heartbeat data without changing pipeline state.

## ADDED Requirements

### Requirement: Distinguish stalled jobs from unknown health

The pipeline check SHALL report stale, invalid, future and error rows without mutating operational data.

#### Scenario: A timestamp cannot be parsed

- **WHEN** the active record has no valid heartbeat
- **THEN** the operator sees an invalid time warning
