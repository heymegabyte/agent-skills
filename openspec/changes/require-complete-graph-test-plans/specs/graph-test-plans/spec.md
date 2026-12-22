## Purpose

Prevent a partially executable plan from reporting a successful targeted run.

## ADDED Requirements

### Requirement: Complete test selection

The runner SHALL use targeted execution only when every submitted path identifies a test in the bound workspace and the broader suite has a nonblank script.

#### Scenario: Missing companion test

- **WHEN** a valid test is paired with an unavailable file
- **THEN** run the broader suite with a fallback notice and omit targeted success

#### Scenario: Invalid suite

- **WHEN** the configured npm script contains only whitespace
- **THEN** reject the configuration before running tests

#### Scenario: Graph lookup is incomplete

- **WHEN** more than twelve distinct direct callers are returned or any direct caller lacks an eligible file
- **THEN** emit an empty test list so the broader suite runs
