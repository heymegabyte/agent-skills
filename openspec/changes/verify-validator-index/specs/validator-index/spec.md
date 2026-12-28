## Purpose

Connect each release requirement to a shipped check or explicit review and identify missing routes even when the total page count looks correct.

## ADDED Requirements

### Requirement: Runnable commands and explicit reviews

The universal validator index SHALL name only shipped scripts and map other requirements to concrete review steps.

#### Scenario: No local validator

- **WHEN** a requirement needs external evidence or interaction
- **THEN** the index describes the check and preserves release accountability.

### Requirement: Route inventory evidence

The index SHALL distinguish planned paths and numeric floors from live content checks.

#### Scenario: Incorrect substitution

- **WHEN** an unrelated URL replaces a required page with the same total count
- **THEN** the documented local command reports the missing route.
