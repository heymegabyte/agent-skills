## Purpose

Plan only the work supported by the request and audit evidence. Identify proposed owners and order verification after all required implementation tasks.

## ADDED Requirements

### Requirement: Evidence-aware advisory graph

The planner SHALL identify proposals as planning only, select every candidate task owner, and include all proposed implementation dependencies before integrated verification.

#### Scenario: Narrow request

- **WHEN** a user asks for a README update without audited gaps
- **THEN** the graph contains no product, deployment or browser tasks and the proposed policy carries no simulated dissent

#### Scenario: Catalog detected

- **WHEN** a product audit identifies an extensible plugin catalog
- **THEN** both unit and browser verification follow both plugin tasks and all task owners belong to the proposed roster
