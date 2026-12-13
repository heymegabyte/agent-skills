## ADDED Requirements

### Requirement: Workshop frontend build

Frontend verification SHALL distinguish a successful fork build from integration in the outer release.

#### Scenario: A fork revision builds cleanly

- **WHEN** a fork revision builds cleanly
- **THEN** verify that the outer workspace consumes the same revision before reporting integrated success
