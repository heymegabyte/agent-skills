## Purpose

Keep aggregate usage consistent across event replays.

## ADDED Requirements

### Requirement: Unambiguous observations

The collector SHALL accept matching repeated observations once and reject conflicting observations with the same session and part identity.

#### Scenario: Contradictory replay

- **WHEN** two records with the same identity contain different usage
- **THEN** both input orders fail without disclosing the payload
