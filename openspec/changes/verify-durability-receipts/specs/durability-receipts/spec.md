## Purpose

Reproduce the archived fault transitions and detect changes in recovery behavior even when summary counts appear plausible.

## ADDED Requirements

### Requirement: Replay controlled durability evidence

The evaluator SHALL issue a passing task 10.2 report only when all six controlled fault transitions meet their expected outcomes. Verification SHALL require agreement with a fresh deterministic replay.

#### Scenario: Original fault report

- **WHEN** the archived task 10.2 receipt is checked
- **THEN** the evaluator reproduces its observations, order, counts and digest without changing the archive

#### Scenario: Contradictory receipt

- **WHEN** a report miscounts outcomes, repeats a fault or changes observed state, ownership, evidence or recovery instructions
- **THEN** verification rejects it even when the evaluation digest was recomputed
