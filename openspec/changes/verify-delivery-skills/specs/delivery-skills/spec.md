## Purpose

Distinguish preflight, publication and production verification so teams can assess interaction quality and choose authorized recovery actions.

## ADDED Requirements

### Requirement: Verifiable release handoff

The five delivery skills SHALL distinguish preflight checks, publication and live verification, with separate recovery decisions for code and data.

#### Scenario: A feature is ready for delivery

- **WHEN** an implementer follows the slice checklist
- **THEN** verification precedes commit and promotion uses that tested identity
- **AND** browser evidence uses isolated synthetic accounts with a verified outcome

#### Scenario: Production regresses

- **WHEN** the operator evaluates recovery
- **THEN** the operator checks the release target, available recovery point and compatible resources
- **AND** production data restoration requires separate authorization

### Requirement: Consistent quality evidence

The shared standard and both quality skills SHALL distinguish the 100 ms interaction target from the 200 ms release ceiling.

#### Scenario: Browser observation is incomplete

- **WHEN** the suite reports skipped tests or has no field samples
- **THEN** the affected behavior or measurement stays unverified
