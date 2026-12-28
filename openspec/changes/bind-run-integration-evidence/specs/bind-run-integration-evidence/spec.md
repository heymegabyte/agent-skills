## Purpose

Bind integration to the final attempt of each recorded node, enforce review outcomes and reject invalid timestamps and worker briefs.

## ADDED Requirements

### Requirement: Verified execution boundaries

The scheduler SHALL preserve the last verifiable state when evidence is incomplete.

#### Scenario: Incomplete evidence

- **WHEN** a caller drops an execution or supplies failed review evidence
- **THEN** reject the phase before recording a new state
