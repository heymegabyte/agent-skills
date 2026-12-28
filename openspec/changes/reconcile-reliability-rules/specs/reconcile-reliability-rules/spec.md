## Purpose

Guide authorized recovery without exposing private data or compounding an incident.

## ADDED Requirements

### Requirement: Bound reliability decisions

The rules SHALL distinguish observations from verified outcomes and preserve operational authority.

#### Scenario: Unknown write result

- **WHEN** a write times out
- **THEN** the operator checks the original outcome before replay and preserves the ownership fence when uncertain

#### Scenario: Failed release

- **WHEN** an alert crosses the release threshold
- **THEN** the operator checks attribution, compatibility and authority before changing traffic or persistent state

#### Scenario: Monitoring qualification

- **WHEN** a threshold or log exporter changes
- **THEN** the operator verifies positive, negative, missing-data and recovery behavior using synthetic inputs
