## Purpose

Convey upstream HTTP failures accurately in MCP tool results while preserving bounded provider diagnostics.

## ADDED Requirements

### Requirement: Reflect upstream status in MCP results

Each hardened handler SHALL flag a non-successful HTTP response with `isError: true` and retain the decoded provider error when the response contains valid JSON within the existing size limit.

#### Scenario: The provider rejects an operation

- **WHEN** the intercepted provider responds with a client or server error
- **THEN** the handler returns a tool error with the original JSON data and makes no additional request

#### Scenario: The provider accepts an operation

- **WHEN** the intercepted provider returns valid JSON with a successful status or returns HTTP 204
- **THEN** the handler returns success with the decoded data or the existing empty object for 204
