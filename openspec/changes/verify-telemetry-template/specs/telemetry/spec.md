## Purpose

Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.

## ADDED Requirements

### Requirement: Proxy responses describe real outcomes

The generated proxy SHALL represent actual upstream responses and never acknowledge nonexistent storage.

#### Scenario: Upstream unavailable

- **WHEN** forwarding fails or times out
- **THEN** the proxy returns a gateway error with no storage claim

#### Scenario: No collector

- **WHEN** a beacon has no collector or a route is unknown
- **THEN** the proxy returns a non-success status without forwarding
