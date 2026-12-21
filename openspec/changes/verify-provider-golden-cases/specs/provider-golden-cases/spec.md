## Purpose

Verify the five provider suites against complete offline fixtures and pinpoint any change in request or response behavior.

## ADDED Requirements

### Requirement: Offline provider evaluation

The source catalog SHALL execute all five provider suites without external requests and reject incomplete evidence.

#### Scenario: A case lacks a response

- **WHEN** a non-list case omits its fixture
- **THEN** the suite fails before calling the handler

#### Scenario: A handler changes its request or result

- **WHEN** the method, URL, body, response shape or error state differs
- **THEN** the case fails with its provider and case ID
