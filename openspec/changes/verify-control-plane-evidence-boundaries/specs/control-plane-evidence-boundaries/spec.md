## Purpose

Keep projected health states and captured reuse proposals tied to the intended evidence and destination.

## ADDED Requirements

### Requirement: Validate health evidence

The projection SHALL reject invalid status values, timestamps and digest formats before selecting a health state.

#### Scenario: Malformed success

- **WHEN** a non-string status coerces to PASS or supplied results differ from their digest
- **THEN** projection fails without returning a healthy state

### Requirement: Preserve proposal destinations

The writer SHALL reject a replaced root and publish complete private files without overwriting previous proposals.

#### Scenario: Root replacement

- **WHEN** the canonical repository directory changes identity after configuration
- **THEN** the writer rejects the request before creating a directory in its replacement

#### Scenario: Repeat publication

- **WHEN** the proposed destination exists
- **THEN** the writer accepts only an exact byte match and preserves conflicting content
