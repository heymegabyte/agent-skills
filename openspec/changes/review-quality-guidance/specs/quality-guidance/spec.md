## Purpose

Ensure quality checks inspect the intended revision and fixture, preserve uncertain outcomes and prevent test runs from causing unintended live actions.

## ADDED Requirements

### Requirement: Quality examples preserve evidence boundaries

The guides SHALL distinguish verified outcomes from missing or mismatched evidence and restrict consequential test actions to authorized isolated fixtures.

#### Scenario: Staged content differs from disk

- **WHEN** a staged placeholder is removed only from the working copy
- **THEN** the staged check still reports the finding

#### Scenario: Invalid review identity

- **WHEN** an otherwise clean review and its expected identifier both contain whitespace only
- **THEN** the review remains incomplete

#### Scenario: Outcome unknown

- **WHEN** a submission times out before a receipt can be verified
- **THEN** the guide requires reconciliation before any retry
