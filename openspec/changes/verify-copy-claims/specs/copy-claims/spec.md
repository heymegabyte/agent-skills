## Purpose

Flag unsupported quantitative claims where local evidence is required and catch prohibited promotional wording across rendered pages.

## ADDED Requirements

### Requirement: Surface-specific copy checks

The checker SHALL enforce banned phrases across all rendered prose and require local citation evidence for quantitative signals on gated long-form routes.

#### Scenario: Marketing and editorial surfaces coexist

- **WHEN** a pricing page and an annual report contain a percentage
- **THEN** only the report requires inline evidence
- **AND** both still fail on banned promotional filler

#### Scenario: Evidence belongs to another paragraph

- **WHEN** the only citation appears outside the claim's block
- **THEN** the long-form check fails with the location and matched quantity
