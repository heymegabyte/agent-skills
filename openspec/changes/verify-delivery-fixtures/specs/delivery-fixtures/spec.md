## Purpose

Verify the exact evidence linking consumers, tasks and scenarios so a fixture fails for the intended reason.

## ADDED Requirements

### Requirement: Trace fixtures prove targeted outcomes

The validator SHALL preserve valid shared evidence and reject incomplete, ambiguous or contradictory references.

#### Scenario: A consumer refers to missing evidence

- **WHEN** adoption cites an absent or unsuccessful receipt
- **THEN** validation identifies the consumer reference even if its release version matches

#### Scenario: One requirement spans multiple tasks

- **WHEN** tasks implement different scenarios for the same observable behavior
- **THEN** the trace accepts compatible definitions and rejects changes to an existing scenario

#### Scenario: Mutation produces a different diagnostic

- **WHEN** a malformed trace fails at an unrelated edge
- **THEN** the negative test fails and reports the mismatched diagnostic
