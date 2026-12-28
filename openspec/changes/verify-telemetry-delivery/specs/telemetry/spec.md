## Purpose

Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.

## ADDED Requirements

### Requirement: Trace delivery evidence

The client SHALL mask sensitive data before delivery and persistence, and count only accepted traces.

#### Scenario: Unconfirmed delivery

- **WHEN** the response is malformed, rejected or late
- **THEN** attempt durable fallback and report its real outcome without exposing payloads

#### Scenario: Overlapping replay

- **WHEN** an append occurs while the reader awaits an acknowledgment
- **THEN** preserve that record for the next replay
- **AND** leave malformed and unconfirmed records recoverable
