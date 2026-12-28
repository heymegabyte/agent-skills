## Purpose

Require valid, correlated Serena tool responses and trustworthy reference evidence before preparing a rename patch.

## ADDED Requirements

### Requirement: Verify Serena tool evidence

The rename adapter SHALL accept only correlated JSON-RPC 2.0 results with valid tool content and report malformed reference evidence through the existing fallback path.

#### Scenario: Invalid tool response

- **WHEN** a server returns a mismatched response, an invalid error flag or malformed content
- **THEN** the client rejects the response and withholds the patch

#### Scenario: Interleaved ping

- **WHEN** a server sends a ping while a tool call is pending
- **THEN** the client replies using the ping identifier and continues waiting for the original result

#### Scenario: Invalid grouped evidence

- **WHEN** a reference report contains a malformed result or blank caller identity
- **THEN** the adapter rejects the evidence before computing reference counts
