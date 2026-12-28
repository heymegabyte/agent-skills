## Purpose

Allocate delivery capacity to distinct proposals and require independent, reproducible reviews before declaring improvement work complete.

## ADDED Requirements

### Requirement: Unique decisions

The engine SHALL reject invalid scores and select each eligible fingerprint at most once within capacity.

#### Scenario: A lower ranked duplicate has a different ID

- **WHEN** two eligible proposals share a normalized title
- **THEN** only the higher ranked one receives delivery identifiers

### Requirement: Independent reviews

The engine SHALL verify refresh inputs and replay the recorded transitions before accepting convergence.

#### Scenario: Replayed review

- **WHEN** a round repeats a timestamp or a saved receipt disagrees with its prior state
- **THEN** the engine rejects the evidence without declaring convergence
