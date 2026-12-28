## Purpose

Preserve the scope of the historical six-target capability assessment and detect contradictory claims about provider execution.

## ADDED Requirements

### Requirement: Consistent task 9.4 capability evidence

The validator SHALL implement the following behavior. Validate the recorded six-target evidence contract without rewriting the historical observation. Enforce unique roles, supported signal types, consistent strengths and matching counts.

#### Scenario: Contradictory evidence

- **WHEN** an inventory claims live execution or contradictory evidence
- **THEN** validation rejects the record

#### Scenario: Historical record

- **WHEN** the checked-in task 9.4 evidence is validated
- **THEN** the record passes without being reinterpreted as a current observation
