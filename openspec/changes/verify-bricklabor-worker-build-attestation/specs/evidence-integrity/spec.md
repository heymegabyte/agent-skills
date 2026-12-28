## ADDED Requirements

### Requirement: Worker attestation

Brick Labor release evidence SHALL bind the source revision and built Worker to the observed deployment version.

#### Scenario: An edge probe succeeds without evidence linking the deployed Worker to the build

- **WHEN** an edge probe succeeds without evidence linking the deployed Worker to the build
- **THEN** record availability and leave build provenance unverified
