## Purpose

Preserve adverse findings and admit only expected telemetry fields.

## ADDED Requirements

### Requirement: Preserve adverse findings and admit only expected telemetry fields.

The implementation SHALL preserve adverse findings and admit only expected telemetry fields.

#### Scenario: a passing result shares a key with a failure

- **WHEN** a passing result shares a key with a failure
- **THEN** keep the failure even if only the passing result includes an evidence reference
