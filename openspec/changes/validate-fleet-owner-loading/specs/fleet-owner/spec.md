## Purpose

Prevent invalid fleet selections from triggering side effects in an owner module.

## ADDED Requirements

### Requirement: Validate selection before loading an owner

The fleet command SHALL reject repeated flags, unknown targets and malformed approval digests before evaluating the owner module.

#### Scenario: Invalid selection

- **WHEN** an invalid selection names a trusted module with startup side effects
- **THEN** the command fails without evaluating that module

#### Scenario: Valid selection

- **WHEN** the operator supplies a known target and absolute module path
- **THEN** the command loads that exact module and reads the selected target before approval
