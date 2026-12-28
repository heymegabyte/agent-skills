## Purpose

Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.

## ADDED Requirements

### Requirement: Gateway trace parity

The gateway SHALL preserve valid parent correlation and emit only supported usage and acknowledgement claims.

#### Scenario: Parent supplied

- **WHEN** the gateway receives a valid version 00 traceparent
- **THEN** the emitted trace uses that trace ID and a fresh span ID with the supplied span as parent

#### Scenario: Unknown success body

- **WHEN** a provider returns a 200 response with an unrelated object
- **THEN** the recorded acceptance is unknown

#### Scenario: Local analytics

- **WHEN** a turn has only a character count
- **THEN** its receipt labels estimates and does not assume consent or a discount
