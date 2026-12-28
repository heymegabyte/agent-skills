## Purpose

Read stable private Claude observations and count only unambiguous outcomes.

## ADDED Requirements

### Requirement: Read stable private Claude observations and count only unambiguous outcomes.

The implementation SHALL read stable private Claude observations and count only unambiguous outcomes.

#### Scenario: an observation claims filtering without reducing output or duplicates a JSON field

- **WHEN** an observation claims filtering without reducing output or duplicates a JSON field
- **THEN** ignore that row and keep valid neighboring outcomes without exporting the rejected text
