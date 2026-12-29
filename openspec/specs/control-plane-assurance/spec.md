# control-plane-assurance Specification

## Purpose

Continuously proves control-plane readiness and converts recovery doctrine into bounded, observable, testable runtime behavior.

## Requirements

### Requirement: The control-plane doctor emits one readiness artifact

The system SHALL run read-only checks for Paperclip, OpenClaw, runners, credentials, backups, accounting, synchronization, provenance, and recovery controls and emit one signed or integrity-addressed artifact.

#### Scenario: A dependency is unreachable

- **WHEN** a doctor probe cannot safely determine dependency health
- **THEN** the artifact reports UNVERIFIED or BLOCKED rather than PASS and preserves sanitized evidence

### Requirement: Recovery follows bounded PACE policy

Executions SHALL apply explicit primary, alternate, contingency, and emergency routes with bounded retries, deadlines, and circuit breakers.

#### Scenario: Primary provider repeatedly times out

- **WHEN** retry and circuit thresholds are reached
- **THEN** the system stops calling that route, selects the next authorized route, and records the transition

### Requirement: Cancellation and checkpoint state propagate

Cancellation, deadlines, and recoverable checkpoints SHALL propagate through orchestrators and child processes.

#### Scenario: Parent execution is cancelled

- **WHEN** a parent receives a terminal cancellation
- **THEN** active children stop within the bounded grace period and reservations are settled or released

### Requirement: Exhausted work is dead-lettered visibly

Work that exhausts authorized recovery SHALL enter a dead-letter state with cause, evidence, accounting status, and a safe replay identity.

#### Scenario: All authorized routes fail

- **WHEN** no PACE route can complete within policy
- **THEN** the issue is not silently retried and a deduplicated dead-letter record is created

### Requirement: Recovery is exercised periodically

The system SHALL run scheduled, non-destructive recovery exercises for database restore, gateway loss, provider outage, runner loss, and credential unavailability.

#### Scenario: Recovery exercise completes

- **WHEN** a game day finishes
- **THEN** its objectives, observed recovery times, failures, evidence, and corrective work are recorded in the authoritative ledger
