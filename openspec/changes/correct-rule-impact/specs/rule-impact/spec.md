## Purpose

Rank rules by verified incoming references, routing priority, pack membership and distinct hooks so maintainers can judge the impact of changes.

## ADDED Requirements

### Requirement: Score incoming evidence from the validated catalog

Rule impact SHALL use incoming visible references, routing priority, actual pack membership and distinct matching hook scripts.

#### Scenario: Asymmetric references

- **WHEN** one rule links to another and mentions itself
- **THEN** only the target receives inbound credit and code examples and metadata are ignored

#### Scenario: Invalid evidence

- **WHEN** pack references are missing or a hook script is an unsafe file type
- **THEN** the scorer exits unsuccessfully without a partial ranking

#### Scenario: Deterministic scoring

- **WHEN** the same evidence is scored from a checkout containing URL punctuation
- **THEN** the score follows the documented components and ties use slug order
