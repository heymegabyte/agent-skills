## Purpose

Keep examples consistent with the security properties they claim.

## ADDED Requirements

### Requirement: Worker defensive examples

The guides SHALL distinguish approximate and coordinated limits and require per-response script authorization and server-side challenge verification.

#### Scenario: Challenge from another form

- **WHEN** a successful challenge carries a different hostname or action
- **THEN** the example rejects it before the protected operation

#### Scenario: Rendering two documents

- **WHEN** the renderer creates separate responses
- **THEN** the policies bind distinct nonces to the corresponding scripts
