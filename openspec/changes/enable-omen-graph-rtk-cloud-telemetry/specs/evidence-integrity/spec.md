## ADDED Requirements

### Requirement: OMEN graph attribution

OMEN graph telemetry SHALL identify the originating gateway run and collector.

#### Scenario: A scheduler canary exits successfully

- **WHEN** a scheduler canary exits successfully
- **THEN** compare its own local RTK receipt with the corresponding cloud counters before reporting end-to-end delivery
