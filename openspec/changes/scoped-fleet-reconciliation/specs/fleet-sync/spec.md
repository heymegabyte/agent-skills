## Purpose

Preview fleet configuration offline, apply reviewed changes to the intended agents and verify the result while preserving operator settings.

## ADDED Requirements

### Requirement: Offline roster

Imports and local planning SHALL leave databases, workspace contents and credentials untouched.

#### Scenario: Missing service access

- **WHEN** an operator checks the packaged roster without a running service
- **THEN** validate all agent inputs and report only offline coverage

### Requirement: Native reconciliation

The owner SHALL explicitly bind updates to company, target, observed revision and reviewed changes.

#### Scenario: Applying drift

- **WHEN** an approved target differs
- **THEN** preserve unrelated state and verify the managed fields after a conditional update
- **AND** reject conflicting identities, unsupported skill states and stale readbacks
