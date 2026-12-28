## Purpose

Require current, reviewable evidence for each decision before generating dependent work.

## ADDED Requirements

### Requirement: Reviewed decision evidence

Hydration SHALL distinguish routine research from prompt-specific reviews with current artifacts.

#### Scenario: A caller supplies labels without supporting records

- **WHEN** a material request lists verified domains but lacks the reviewed evidence
- **THEN** readiness stays blocked with an action for each missing requirement

#### Scenario: A reviewer supplies dated evidence

- **WHEN** the source, scope, decision impact and content hashes are valid
- **THEN** the CLI and library resolve the same evidence and gate
- **AND** changes to the reviewed bytes prevent cascade generation
