## Purpose

Preserve the task and scenario relationships that justify admission of an improvement during planning and execution.

## ADDED Requirements

### Requirement: Validate content-derived task relationships

Each mapped task SHALL cover a nested scenario for every named requirement. Every scenario SHALL be traced under its own parent. Fenced examples SHALL provide no coverage.

#### Scenario: Scenarios are swapped

- **WHEN** a task lists only a scenario belonging to another requirement
- **THEN** compilation fails even if every scenario name occurs elsewhere

### Requirement: Verify admitted improvement tasks

Each admitted improvement SHALL have all required task identifiers mapped to its exact heading in one change before materialization or worker dispatch.

#### Scenario: Identifiers are exchanged

- **WHEN** an improvement identifier appears only on an unrelated task
- **THEN** the planner rejects the draft and an independent compiler cannot dispatch that plan
