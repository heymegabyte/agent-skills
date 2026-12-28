## Purpose

Give tool callers consistent outcomes for transport failures, malformed JSON and intentionally empty responses without exposing upstream diagnostics.

## ADDED Requirements

### Requirement: Tool outcomes

The JSON helper SHALL distinguish failed requests, invalid JSON and intentional empty success responses without echoing untrusted diagnostics.

#### Scenario: Malformed success

- **WHEN** a successful JSON endpoint returns invalid data
- **THEN** produce a tool error with a stable code

#### Scenario: Upstream failure

- **WHEN** a non-success status or rejected fetch occurs
- **THEN** keep the failure category and omit the upstream message

#### Scenario: Intentional empty response

- **WHEN** a server returns 204 or 205
- **THEN** retain the empty success object
