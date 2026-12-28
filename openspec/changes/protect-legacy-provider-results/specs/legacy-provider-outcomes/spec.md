## Purpose

Keep the eight legacy stdio provider packages usable without exposing provider errors or accepting malformed responses.

## ADDED Requirements

### Requirement: Stable provider outcomes

Legacy adapters SHALL preserve the existing tool surface and send validated requests with a 30-second deadline. They SHALL return fixed errors for invalid arguments, failed requests, invalid JSON and responses exceeding 1,048,576 bytes.

#### Scenario: Provider rejects a call

- **WHEN** an upstream error contains a private diagnostic
- **THEN** the tool reports HTTP_ERROR with the numeric status and omits the body

#### Scenario: Pruned operation remains unavailable

- **WHEN** the package is rebuilt
- **THEN** previously disabled branches remain guarded and absent from discovery

#### Scenario: A local fixture is corrupted

- **WHEN** either compiled Resend module differs from the locked build
- **THEN** the build check fails
