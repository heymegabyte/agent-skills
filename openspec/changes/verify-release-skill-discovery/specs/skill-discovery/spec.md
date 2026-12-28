## Purpose

Help people and agents find the right skill through task-specific descriptions and reliable indexes. Report differences between generated copies and source metadata.

## ADDED Requirements

### Requirement: Release discovery

The guide SHALL link each canonical skill once and generators SHALL protect other files.

#### Scenario: Reader looks up a named skill

- **WHEN** the catalog includes a named skill
- **THEN** both indexes link its source and the portability guide

#### Scenario: Invalid refresh

- **WHEN** an input is linked or mirror flags are invalid
- **THEN** regeneration fails before changing any mirror

#### Scenario: Existing mirrors

- **WHEN** generated content changes
- **THEN** refreshing preserves other hard links and identical files
