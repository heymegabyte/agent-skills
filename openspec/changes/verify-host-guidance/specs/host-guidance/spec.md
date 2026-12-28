## Purpose

Separate recorded machine inventory from current authorization and readiness.

## ADDED Requirements

### Requirement: Host readiness

Machine profiles SHALL distinguish recorded software and accounts from readiness for the requested work.

#### Scenario: Historical session

- **WHEN** a recorded login or CLI version is available
- **THEN** the guide directs the operator to verify the selected client on the target machine

### Requirement: Explicit setup scope

Bootstrap guidance SHALL identify remote writes, persistent service changes and manual dispatch boundaries.

#### Scenario: Inventory review

- **WHEN** only a current-state check is required
- **THEN** the operator can inspect state without invoking the setup script or dispatching a workflow
