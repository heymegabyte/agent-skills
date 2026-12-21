## Purpose

Help maintainers choose the appropriate planning rule and distinguish a recorded request from an approved implementation plan.

## ADDED Requirements

### Requirement: Identify planning responsibilities

The five planning rules SHALL identify their own decision boundary and preserve whole-change ownership.

#### Scenario: Choose a planning rule

- **WHEN** a reader inspects the catalog
- **THEN** each description states its distinct use and the referenced review and trace contracts are available

### Requirement: Portable intake

The greenfield example SHALL use the packaged CLI wrapper with standard input and distinguish intake from approved architecture.

#### Scenario: Incomplete evidence

- **WHEN** an unassigned greenfield request is hydrated offline with cascade requested
- **THEN** the request is preserved and no cascade or OpenSpec mutation occurs

#### Scenario: Focused fix

- **WHEN** the same entry point receives a small defect
- **THEN** it remains on the focused route
