## Purpose

Help maintainers archive changes without losing requirements or creating incomplete capability descriptions.

## ADDED Requirements

### Requirement: Consistent initial purpose

Changes that introduce the same new capability SHALL supply the same descriptive purpose regardless of archive order.

#### Scenario: Another change creates the baseline first

- **WHEN** two active changes add distinct requirements to a new capability
- **THEN** either archive order preserves the same purpose and both requirements
