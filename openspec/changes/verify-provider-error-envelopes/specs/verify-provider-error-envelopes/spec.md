## Purpose

Detect private provider details and malformed expectations before accepting offline results.

## ADDED Requirements

### Requirement: Inspect error channels and declared constraints

The evaluation SHALL reject unreviewed error fields and malformed schema rules before accepting a fixture.

#### Scenario: Extra diagnostic

- **WHEN** a limit result includes metadata or altered diagnostic text
- **THEN** the evaluation fails even with the correct error code

#### Scenario: Invalid optional pattern

- **WHEN** an absent optional field has an invalid regular expression
- **THEN** evaluation rejects the fixture
