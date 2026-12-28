## Purpose

Guide teams toward consent-aware analytics with reproducible counts and release decisions independent of experiment assignment.

## ADDED Requirements

### Requirement: Reproducible measurement

The guides SHALL restrict optional capture to approved event fields and destinations. They SHALL count distinct eligible units in temporal order and disclose undefined denominators.

#### Scenario: A user withdraws consent

- **WHEN** a previously eligible user withdraws consent
- **THEN** subsequent optional actions produce no capture payload

#### Scenario: Retried events and unrelated accounts

- **WHEN** a publication repeats or an event has the same user ID in another organization
- **THEN** the original signup counts at most once and only matching events contribute

### Requirement: One release authority

The examples SHALL follow the shared release policy and keep experimental reporting separate from feature availability.

#### Scenario: A provider returns an unexpected value

- **WHEN** the final gate receives a missing or non-boolean decision
- **THEN** it keeps the feature hidden even for a selected experiment variant
