## Purpose

Resume a run from validated checkpoints without losing ownership, dependencies or newer work. Require consistent evidence for each recorded outcome.

## ADDED Requirements

### Requirement: Restart preserves current work

Writers SHALL preserve newer work. Recovery SHALL restore blocked dependencies and the last active attempt.

#### Scenario: Two writers diverge

- **WHEN** a direct save conflicts with persisted history
- **THEN** it fails without replacing the newer file

#### Scenario: Stalled dispatch

- **WHEN** an accepted reassignment is saved and reloaded
- **THEN** the new worker owns exactly one active attempt and prior blockers remain visible

#### Scenario: Invalid ordering

- **WHEN** a heartbeat predates the prior heartbeat or dependencies form a cycle
- **THEN** the mutation fails before publication
