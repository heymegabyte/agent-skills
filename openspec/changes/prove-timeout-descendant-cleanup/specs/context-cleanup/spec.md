## Purpose

Prove timeout cleanup by observing a running descendant and confirming that it releases its resource before the deadline.

## ADDED Requirements

### Requirement: Descendant cleanup evidence

Timeout tests SHALL observe child readiness and release of a resource owned by that child before accepting cleanup.

#### Scenario: Descendant never starts

- **WHEN** a fixture parent runs without a ready child
- **THEN** the test fails for missing child evidence

#### Scenario: Descendant survives

- **WHEN** a timeout leaves a child holding the resource beyond the cleanup bound
- **THEN** the test fails even if the parent has exited
