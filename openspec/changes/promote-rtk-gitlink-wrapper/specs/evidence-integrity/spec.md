## ADDED Requirements

### Requirement: GitLink caller receipt

GitLink wrapper promotion SHALL identify the caller pin and actual trigger of the verifying run.

#### Scenario: Only a manually dispatched run is available

- **WHEN** only a manually dispatched run is available
- **THEN** record its counters and keep recurring execution unverified
