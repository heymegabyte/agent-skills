## Purpose

Define a reliable handoff from verified provider events to tenant-scoped, recoverable business effects.

## ADDED Requirements

### Requirement: Durable webhook acceptance

Guidance SHALL require provider-specific authentication and durable acceptance before acknowledging asynchronous event delivery.

#### Scenario: Duplicate event

- **WHEN** two valid deliveries share a scoped key and equivalent work
- **THEN** the receiver persists one recoverable work item and never starts a second effect from the duplicate request

#### Scenario: Expired worker

- **WHEN** a consumer loses its claim and a successor claims the item
- **THEN** the old worker cannot finalize the successor's record

#### Scenario: Invalid request

- **WHEN** the signature or payload is invalid
- **THEN** reject before dispatch without exposing sensitive details
