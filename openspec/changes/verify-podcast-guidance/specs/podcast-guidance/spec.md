## Purpose

Keep podcast production within approved costs and scope, and verify accessible media and distribution permissions before release.

## ADDED Requirements

### Requirement: Scope and reconcile media generation

The pipeline SHALL preserve approved scope and require a bounded reservation decision before a paid attempt.

#### Scenario: Pending attempt

- **WHEN** the previous request has an unknown outcome
- **THEN** the example refuses another attempt until reconciliation.

#### Scenario: Required omission

- **WHEN** an approved required artifact remains unresolved
- **THEN** the guide blocks release and records the missing evidence.

### Requirement: Verify public media

The guide SHALL tie published metadata to the actual episode, gallery and explainer, including accessible alternatives and approved distribution.

#### Scenario: Directory submission

- **WHEN** a feed passes local review without explicit submission authorization
- **THEN** publication to directories remains pending.
