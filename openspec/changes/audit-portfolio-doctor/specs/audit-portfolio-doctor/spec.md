## Purpose

Make local portfolio doctor outcomes depend on service evidence.

## ADDED Requirements

### Requirement: Interpret portfolio reports

The probe SHALL distinguish observed failure from incomplete evidence and keep raw output private.

#### Scenario: Gateway outage

- **WHEN** the report command succeeds and the gateway is unhealthy
- **THEN** the probe fails.

#### Scenario: Incomplete evidence

- **WHEN** runner status is unknown or the report is stale
- **THEN** the probe cannot pass.
