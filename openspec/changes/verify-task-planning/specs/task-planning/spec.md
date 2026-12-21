## Purpose

Assign each task to the earliest safe group of parallel work and detect dependency errors or resource conflicts before execution.

## ADDED Requirements

### Requirement: Consistent planning graph

The advisory planner SHALL assign each task to the earliest dependency-ready wave exactly once and reject missing, duplicate or cyclic dependencies.

#### Scenario: Resource collision

- **WHEN** parallel tasks reuse a workspace or port
- **THEN** the planner rejects the ambiguous wave

#### Scenario: Sample release readiness

- **WHEN** the shipped sample is checked
- **THEN** every skill resolves, each output is owned, all work leads to release and the test task follows payment and polish

#### Scenario: Documentation-only plan

- **WHEN** a request only updates a README
- **THEN** the plan contains no browser targets or deployment requirement
