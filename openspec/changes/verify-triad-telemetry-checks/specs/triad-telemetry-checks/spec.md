## Purpose

Verify telemetry acknowledgments, prompt recovery, deadlines and architect registrations independently in isolated fixtures.

## ADDED Requirements

### Requirement: Verify triad contracts independently

Offline tests SHALL distinguish Langfuse delivery protocols, exercise prompt recovery and deadline propagation, and validate each supported architect and unique package registration.

#### Scenario: Unconfirmed acknowledgement

- **WHEN** a legacy acknowledgement names a different trace
- **THEN** the suite requires the original trace to remain queued until explicitly confirmed

#### Scenario: Prompt service outage

- **WHEN** a previously cached prompt becomes unavailable
- **THEN** the suite verifies a matching cached value and the independent fallback for an unknown name

#### Scenario: Catalog or architect regression

- **WHEN** an accepted architect disappears or a registration repeats
- **THEN** the suite fails even if all tier sizes remain unchanged

#### Scenario: Fixture cleanup

- **WHEN** an isolated run completes
- **THEN** its temporary queues and example repositories are removed
