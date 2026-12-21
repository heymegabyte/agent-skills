## Purpose

Base visual acceptance on complete, independently reviewed captures and measured outcomes for every required route, state and width.

## ADDED Requirements

### Requirement: Evidence-based visual reports

The checker SHALL require every route and state from the scope at all six widths, bind each review to its captures, and compute outcomes from evidence.

#### Scenario: A capture or independent review is missing

- **WHEN** the submitted matrix omits a required entry, includes a repeated width or reuses a path
- **THEN** the command rejects the submission and identifies missing or inconsistent evidence

#### Scenario: The recorded artifacts disagree

- **WHEN** a digest, image size, route, timestamp or reviewer differs from the expected record
- **THEN** no passing review can be returned

#### Scenario: Findings remain

- **WHEN** an issue, failed interaction, low review score, axe finding or missed Lighthouse budget is present
- **THEN** the derived verdict fails even if other observations passed
