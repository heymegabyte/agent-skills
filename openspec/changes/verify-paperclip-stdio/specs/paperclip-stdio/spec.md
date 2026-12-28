## Purpose

Validate tool requests before dispatch and confirm all three output files before crediting a successful transfer.

## ADDED Requirements

### Requirement: Validate every tool request

The built-in transport SHALL validate the envelope, protocol context and tool name before dispatch.

#### Scenario: Invalid request

- **WHEN** a client omits protocol context or calls an undeclared tool
- **THEN** the server returns an error without invoking a tool

### Requirement: Observe completion

The controller SHALL withhold success until the peer confirms delivery and all three files can be verified.

#### Scenario: Partial write

- **WHEN** a peer reports success but leaves an unchanged file
- **THEN** the controller exits unsuccessfully without retry
