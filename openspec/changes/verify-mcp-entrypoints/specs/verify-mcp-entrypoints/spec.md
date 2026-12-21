## Purpose

Distinguish unknown tool names from failed operations and protect diagnostics on the provider protocol boundary.

## ADDED Requirements

### Requirement: Reject unknown calls at the protocol boundary

Each generated dispatcher SHALL reject unknown names with JSON-RPC code -32602 without reflecting input or contacting a provider.

#### Scenario: Cached tool is absent

- **WHEN** a client requests a tool outside the published inventory
- **THEN** the server returns a fixed protocol error and remains available for another request

#### Scenario: Known operation fails

- **WHEN** an advertised operation encounters a provider failure
- **THEN** the tool result retains its error flag

### Requirement: Protect stdio startup

The server SHALL exit unsuccessfully on rejected transport initialization without printing exception text.

#### Scenario: Transport rejects with private context

- **WHEN** the transport connection fails
- **THEN** stderr receives a constant diagnostic and stdout receives no diagnostic
