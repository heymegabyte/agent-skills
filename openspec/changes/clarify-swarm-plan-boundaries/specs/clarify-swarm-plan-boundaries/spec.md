## Purpose

Prevent ambiguous output ownership or activation claims from reaching readers of advisory parallel work plans.

## ADDED Requirements

### Requirement: Independent ownership

A plan SHALL reject overlapping claims from independent tasks across the complete dependency graph.

#### Scenario: Separate waves lack a dependency

- **WHEN** a task owns a directory and an unrelated task later claims a file under it
- **THEN** compilation rejects the plan even when slots and ports differ

#### Scenario: Dependent work reuses a path

- **WHEN** the earlier owner is a transitive prerequisite
- **THEN** the dependent task may reuse that path

### Requirement: Planning boundaries

The planner SHALL describe proposed resources and checks without representing live reservations or permission to publish.

#### Scenario: Application planning

- **WHEN** a plan includes implementation and browser verification tasks
- **THEN** viewport targets remain available without implying a deployment, reservation or cross-repository write
