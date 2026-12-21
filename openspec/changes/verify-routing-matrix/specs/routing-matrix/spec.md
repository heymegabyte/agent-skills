## Purpose

Show which skills the shipped routing suite actually selects and reproduce those selections from an unpacked release.

## ADDED Requirements

### Requirement: Shared routing coverage

The release SHALL demonstrate deterministic positive routing for every catalog skill and identify shared fixture coverage separately from local evaluation files.

#### Scenario: Negative example

- **WHEN** a skill appears only in a forbidden list
- **THEN** the authoring report does not credit that skill with positive coverage

#### Scenario: Extracted release

- **WHEN** the offline evaluator runs from the unpacked package
- **THEN** the route outcomes match the distributed cases in order

#### Scenario: Missing descriptions

- **WHEN** a rule and a skill each supply only a level-one heading
- **THEN** the rule has a router fallback and the skill still needs a description
