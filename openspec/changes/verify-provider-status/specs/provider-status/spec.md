## Purpose

Distinguish an installed provider CLI from a confirmed session or available model through bounded checks that keep credentials and command output private.

## ADDED Requirements

### Requirement: Bounded local status checks

The validator SHALL implement the following behavior. Use presence-only broker checks and bound each noninteractive CLI inspection. Report installation, status and model listing separately. Preserve the existing policy verdict and withhold raw subprocess output.

#### Scenario: Status failure

- **WHEN** a CLI fails, times out or emits invalid data
- **THEN** the checker must leave the signal unconfirmed and suppress raw diagnostics

#### Scenario: Presence only

- **WHEN** the checker inspects the broker
- **THEN** only the documented presence interface may be used

#### Scenario: Antigravity status

- **WHEN** the user checks the Antigravity CLI
- **THEN** the launcher accepts only noninteractive diagnostics for that CLI
