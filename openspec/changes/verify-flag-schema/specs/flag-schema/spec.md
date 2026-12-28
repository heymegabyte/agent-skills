## Purpose

Keep new flags disabled until rollout and ensure emergency stops override conflicting activation requests.

## ADDED Requirements

### Requirement: Packaged registry example

The published example SHALL default to an experimental disabled flag and reject invalid registry values. An emergency stop SHALL take precedence over an override.

#### Scenario: An operator tests the published DDL

- **WHEN** an operator inserts a key and attempts to enable a stopped flag
- **THEN** the default rollout is zero and the conflicting update fails
