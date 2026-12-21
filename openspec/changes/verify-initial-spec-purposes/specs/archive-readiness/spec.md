## Purpose

Help maintainers archive changes without losing requirements or creating incomplete capability descriptions.

## ADDED Requirements

### Requirement: Initial capability descriptions

Each active delta introducing a capability SHALL provide a descriptive purpose that survives creation of the baseline and passes strict validation.

#### Scenario: Missing purpose

- **WHEN** an initial delta has no visible purpose or contains only a placeholder
- **THEN** report the path before archive even if ordinary change validation succeeds

#### Scenario: Existing baseline

- **WHEN** a capability already has a baseline
- **THEN** leave its existing purpose in place and allow a delta without a repeated purpose
