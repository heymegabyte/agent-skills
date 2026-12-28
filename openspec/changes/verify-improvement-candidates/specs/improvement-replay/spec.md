## Purpose

Reproduce improvement rankings from the full candidate history so omitted proposals and invalid dates cannot change promotion decisions.

## ADDED Requirements

### Requirement: Replay candidate selection

The phase verifier SHALL reproduce every ranked decision from the recorded candidates, policy and prior accepted fingerprints before promotion.

#### Scenario: Recalculated digest

- **WHEN** a stored ranking loses a rejected candidate or changes a task and its digest is recalculated
- **THEN** verification rejects the contradiction

#### Scenario: Prior wave

- **WHEN** an improvement repeats a prior accepted proposal
- **THEN** the exclusion survives persistence and replay

#### Scenario: Invalid calendar date

- **WHEN** an evaluation or evidence refresh references a nonexistent day
- **THEN** recording fails before it can advance convergence
