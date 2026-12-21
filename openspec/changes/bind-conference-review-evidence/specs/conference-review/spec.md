## Purpose

Keep protected conference decisions attributable to the requested action and independent reviewer families.

## ADDED Requirements

### Requirement: Action-specific conference review

The conference SHALL require two eligible architects and separate evidence per assigned reviewer family for protected work.

#### Scenario: Mixed request

- **WHEN** a request rotates OAuth credentials, force pushes and sends emails
- **THEN** the gate requires all three scopes and blocks missing or duplicate review references

#### Scenario: Distinct targets

- **WHEN** otherwise identical reviews address different deletion targets
- **THEN** their receipt identifiers differ without storing raw prompts
