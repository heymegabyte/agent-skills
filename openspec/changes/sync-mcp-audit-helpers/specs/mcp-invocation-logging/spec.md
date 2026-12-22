## Purpose

Preserve tool behavior and minimize sensitive information when recording MCP invocation outcomes. Verify helper behavior separately from deployed D1 delivery.

## ADDED Requirements

### Requirement: Audit isolation

Generated audit helpers SHALL preserve the original handler outcome and attempt only a bounded wait for audit storage.

#### Scenario: A provider returns a tool failure

- **WHEN** a handler resolves to a result with isError set to true
- **THEN** classify the invocation as an error and return the same result without storing its content

#### Scenario: Unavailable audit storage

- **WHEN** serialization fails or storage never acknowledges a write
- **THEN** return the original value or rethrow the same exception without replaying the handler

### Requirement: Shipped helper parity

Generated and checked-in helpers SHALL use the same reviewed source and migration contract.

#### Scenario: Sensitive nested arguments

- **WHEN** recognized secrets change inside nested arguments
- **THEN** the stored argument fingerprint remains independent of those secret values
