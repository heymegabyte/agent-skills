## Purpose

Route release, goal, ownership and component requests to specific rules while preserving verified release facts.

## ADDED Requirements

### Requirement: Route specific rule requests

The router SHALL select the requested release, goal, company or theme.tools rule by phrase while keeping unrelated generic prompts separate.

#### Scenario: Specific requests

- **WHEN** a user requests a portfolio controller mapping or a json-render consumer shell
- **THEN** the corresponding rule appears as a trigger match on both offline passes

### Requirement: Verify release facts

Distribution instructions SHALL use facts and authority for the current release.

#### Scenario: Uncertain receipt

- **WHEN** a submit has an unknown outcome
- **THEN** check the release status before attempting another submission
