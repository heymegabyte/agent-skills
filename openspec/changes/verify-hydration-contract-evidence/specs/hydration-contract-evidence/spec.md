## Purpose

Verify the origin, scope and content of research and planning evidence throughout prompt preparation.

## ADDED Requirements

### Requirement: Verify hydration evidence end to end

The offline suite SHALL verify the content, scope and identity of selected evidence and remove its own temporary directories.

#### Scenario: Research and scope

- **WHEN** primary and repository receipts are selected
- **THEN** verify digests and provenance, collapse duplicate scope and reject stale, future or out-of-scope evidence

#### Scenario: Bounded assumptions

- **WHEN** the progress threshold is crossed or a persisted assumption is changed
- **THEN** distinguish valid progress from inconsistent state and detect shared mutable references

#### Scenario: Planning outputs

- **WHEN** the planner produces a focused fix, catalog inventory or single-provider brief
- **THEN** verify the reproduction, requirement identities and exact provider input and output digests

#### Scenario: Fixture cleanup

- **WHEN** a test succeeds or fails
- **THEN** remove every checkout it created
