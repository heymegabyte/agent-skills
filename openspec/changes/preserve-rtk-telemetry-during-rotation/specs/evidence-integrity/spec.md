## ADDED Requirements

### Requirement: Concurrent telemetry writes

Rotation SHALL retain committed telemetry across the archived and active spools.

#### Scenario: A writer appends during rotation

- **WHEN** a writer appends during rotation
- **THEN** verify every accepted record is recoverable exactly once across the resulting spools
