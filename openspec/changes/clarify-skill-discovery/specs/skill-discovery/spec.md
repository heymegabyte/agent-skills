## Purpose

Help people and agents find the right skill through task-specific descriptions and reliable indexes. Report differences between generated copies and source metadata.

## ADDED Requirements

### Requirement: Task-specific discovery descriptions

Skill descriptions SHALL lead with activation conditions and stay within the portable Unicode character limit.

#### Scenario: Similar operations

- **WHEN** a user distinguishes company coordination from recording a stage verdict
- **THEN** the corresponding descriptions retain separate ownership and assignment cues

#### Scenario: Generated API skill

- **WHEN** the source title contains punctuation or the metadata exceeds the portable limit
- **THEN** the generated description stays bounded and the default title trigger remains a single phrase

#### Scenario: Generated projections

- **WHEN** a root skill description changes
- **THEN** both Codex projections retain the canonical description
