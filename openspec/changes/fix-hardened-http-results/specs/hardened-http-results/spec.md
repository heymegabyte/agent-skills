## Purpose

Convey upstream HTTP failures accurately in MCP tool results while preserving bounded provider diagnostics.

## ADDED Requirements

### Requirement: Reflect upstream status in MCP results

Each hardened handler SHALL flag a non-successful HTTP response with `isError: true` and report the numeric status without forwarding the response body.

#### Scenario: The provider rejects an operation

- **WHEN** the intercepted provider responds with a client or server error
- **THEN** the handler returns a tool error with HTTP_ERROR and the numeric status and makes no additional request

#### Scenario: The provider accepts an operation

- **WHEN** the intercepted provider returns valid JSON with a successful status or returns HTTP 204 or 205
- **THEN** the handler returns success with the decoded data or the existing empty object for 204 or 205
