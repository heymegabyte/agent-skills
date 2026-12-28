## Purpose

Give readers a task-specific starting point when opening a skill directly without its catalog description.

## ADDED Requirements

### Requirement: Visible skill introductions

The ten affected skills SHALL provide a visible introduction between their title and first section without changing discovery metadata.

#### Scenario: Direct reading

- **WHEN** a reader opens one of the ten previously flagged skills
- **THEN** the first prose sentence identifies its practical task and expected result

#### Scenario: Discovery audit

- **WHEN** the existing skill discovery audit runs
- **THEN** none of the ten entries reports a missing summary and all retain their routing metadata
