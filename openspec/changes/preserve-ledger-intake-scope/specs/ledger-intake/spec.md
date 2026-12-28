## Purpose

Track large requests without discarding their source or treating a partial delivery as completion. Keep work recoverable across bounded runs.

## ADDED Requirements

### Requirement: Preserve the scope of ledger intake

The ledger instruction SHALL protect the source and carry all requested outcomes through verification.

#### Scenario: One item finishes

- **WHEN** another authorized item is ready within the current run
- **THEN** continue without treating the checkpoint as completion

#### Scenario: A source file is summarized

- **WHEN** an agent records the requirements of a supplied file
- **THEN** retain the input unless removal is expressly authorized and recovery verified
