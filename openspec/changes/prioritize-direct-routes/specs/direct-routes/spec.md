## Purpose

Reserve required guidance and recovery capacity before fitting explicit requests and their dependencies ahead of indirect suggestions.

## ADDED Requirements

### Requirement: Prefer direct requests

The router SHALL budget mandatory items and reserved recovery first, followed by explicit phrase matches before indirect candidates.

#### Scenario: Competition for remaining budget

- **WHEN** several indirect pack members compete with a direct match that fits with its dependencies
- **THEN** select the direct group before the indirect entries

#### Scenario: Insufficient remaining capacity

- **WHEN** the requested group does not fit after mandatory and reserved entries
- **THEN** skip the whole group and allow smaller groups within budget
