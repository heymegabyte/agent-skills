# event-driven-agent-execution Specification

## Purpose

Makes autonomous agents responsive to meaningful state changes without wasting budget on frequent, unproductive polling.

## Requirements

### Requirement: Material events wake the responsible agent

Assignment, comment, approval, dependency, deadline, failure, and cancellation events SHALL wake the responsible agent when actionable.

#### Scenario: Dependency becomes complete

- **WHEN** a blocked issue's final dependency reaches a successful terminal state
- **THEN** the assigned agent receives one wake event carrying the issue and dependency correlation identities

### Requirement: Wake delivery is deduplicated and coalesced

The system SHALL deduplicate repeated events and coalesce compatible events for the same work item within a bounded window.

#### Scenario: Provider redelivers a webhook

- **WHEN** an event with the same idempotency identity is received repeatedly
- **THEN** no duplicate logical execution is created

### Requirement: Supervisory heartbeats are bounded

Periodic heartbeats SHALL be reserved for supervisory reconciliation and configured with explicit cadence, budget, and no-op suppression.

#### Scenario: No actionable state exists

- **WHEN** a supervisory heartbeat finds no stale, blocked, or newly actionable work
- **THEN** it records a lightweight health result without launching downstream agent execution

### Requirement: Wake rules are observable

Each wake SHALL record its trigger, policy decision, target, resulting execution, and suppression reason when no execution starts.

#### Scenario: Wake is suppressed by budget policy

- **WHEN** an actionable event arrives for a budget-exhausted scope
- **THEN** the event remains linked to the work item and records budget enforcement as the suppression reason
