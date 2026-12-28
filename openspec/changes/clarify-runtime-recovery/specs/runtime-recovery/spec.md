## Purpose

Keep recovery procedures reproducible without altering earlier evidence.

## ADDED Requirements

### Requirement: Evidence-safe operator examples

Guides SHALL distinguish local simulation, validated structure and observed delivery.

#### Scenario: Prior snapshot exists

- **WHEN** a recovery reference already exists
- **THEN** the manual command refuses to replace it

#### Scenario: Missing evidence

- **WHEN** reconciliation is valid but incomplete
- **THEN** the operator inspects missing edges and leaves delivery open
