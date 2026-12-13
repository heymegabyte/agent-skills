## ADDED Requirements

### Requirement: Codex graph counters

Codex graph telemetry SHALL correlate the collector, run and RTK counters.

#### Scenario: Local recall succeeds but the cloud record lacks those counters

- **WHEN** local recall succeeds but the cloud record lacks those counters
- **THEN** report recall success independently and leave export verification open
