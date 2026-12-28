## Purpose

Keep credential entry private and enrollment recoverable.

## ADDED Requirements

### Requirement: Private interactive enrollment

Both commands SHALL reject nonterminal input and prevent credential overwrites.

#### Scenario: No safe input

- **WHEN** input is redirected or echo suppression fails
- **THEN** reject enrollment without persisting a credential

#### Scenario: Existing or linked destination

- **WHEN** a protected directory is linked or a target is already present
- **THEN** preserve existing files and reject the write

#### Scenario: Successful enrollment

- **WHEN** an operator enters valid values at a terminal
- **THEN** persist owner-only files without echoing the secret or publishing partial content
