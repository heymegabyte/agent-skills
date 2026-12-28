# authoritative-work-ledger Specification

## Purpose
Defines Paperclip as the durable authority for autonomous work while preserving traceable synchronization with planning, source-control, and runtime systems.

## Requirements

### Requirement: Paperclip owns work lifecycle state
The system SHALL treat Paperclip identifiers and lifecycle state as authoritative for projects, issues, assignments, approvals, and execution outcomes.

#### Scenario: Conflicting downstream state
- **WHEN** GitHub, OpenSpec, or a runtime reports lifecycle state that conflicts with Paperclip
- **THEN** the system preserves Paperclip state, records the conflict, and reconciles the downstream projection without duplicating work

### Requirement: Synchronization is idempotent and attributable
Every synchronized object SHALL carry stable origin, correlation, and idempotency identifiers plus a durable reconciliation receipt.

#### Scenario: Delivery is retried
- **WHEN** the same source event is delivered more than once
- **THEN** exactly one logical mutation is visible and every attempt is attributable to the same correlation identity

### Requirement: Executions reach explicit terminal states
Every accepted execution SHALL end as succeeded, failed, cancelled, dead-lettered, or blocked, with evidence and accounting closure.

#### Scenario: Worker disappears mid-execution
- **WHEN** an execution exceeds its lease and recovery policy
- **THEN** the ledger records a terminal or recoverable state rather than leaving the work silently pending

### Requirement: Paperclip upgrades are rehearsed and reversible
An upgrade SHALL require a pinned target, fresh backup, successful restore rehearsal, migration smoke checks, and a recorded rollback point before promotion.

#### Scenario: Migration verification fails
- **WHEN** the upgraded instance fails schema, API, or synchronization smoke checks
- **THEN** promotion stops and the prior version and data state remain recoverable
