## ADDED Requirements

### Requirement: Research admission

Hydration SHALL require both a valid research configuration and a policy decision requesting research before contacting the broker.

#### Scenario: The request is offline or the operator configuration is invalid

- **WHEN** the request is offline or the operator configuration is invalid
- **THEN** make no broker request and report invalid configuration separately from a normal offline result
