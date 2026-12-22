## Purpose

Ensure a comparison uses the intended fixture and top-level session.

## ADDED Requirements

### Requirement: Verify comparison inputs

The paired evaluator SHALL require the exact local search output before running a provider and reject observations belonging to another session or a nested tool.

#### Scenario: The last row differs

- **WHEN** the baseline contains the expected first marker and row count but different final bytes
- **THEN** the evaluator rejects the baseline before launching a turn

#### Scenario: Session conflict on an auxiliary event

- **WHEN** an auxiliary event declares a session other than the initialized session
- **THEN** the evaluator rejects the stream without printing the event

#### Scenario: Nested tool result

- **WHEN** a tool exchange belongs to a parent tool
- **THEN** it cannot establish a successful foreground comparison
