## Purpose

Preserve the direction of coordinated directives so reviewers can distinguish matching policies from opposing ones.

## ADDED Requirements

### Requirement: Coordinated prohibition scope

The contradiction scanner SHALL apply a shared leading prohibition to coordinated action verbs while retaining the original physical source location.

#### Scenario: Explicit negative list

- **WHEN** a prohibited list includes a second action that a separate file requires
- **THEN** the report identifies the conflict and shows the governing modifier and relevant action

#### Scenario: Independent directive

- **WHEN** the next action starts a new sentence or an explicit contrast
- **THEN** the scanner classifies it independently of the previous prohibition
