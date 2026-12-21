## Purpose

Reproduce controlled operational evaluations from committed inputs and detect substituted scenarios or claims of independent execution.

## ADDED Requirements

### Requirement: Reproducible operational evidence

The controlled evaluator SHALL hash the fixture bytes used for execution, release temporary checkouts and reject a supplied report that does not match deterministic replay.

#### Scenario: Misattributed or substituted evidence

- **WHEN** a controlled result repeats another scenario, changes observations or claims independent execution
- **THEN** verification rejects the result

#### Scenario: Historical reproduction

- **WHEN** all four scenarios run against the committed inputs
- **THEN** the output matches the original report and the harness removes its temporary directories
