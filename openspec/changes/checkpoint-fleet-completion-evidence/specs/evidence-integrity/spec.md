## ADDED Requirements

### Requirement: Incomplete progress

A progress checkpoint SHALL remain distinguishable from a terminal completion receipt.

#### Scenario: A worker stops after publishing initial progress

- **WHEN** a worker stops after publishing initial progress
- **THEN** retain the partial evidence and leave the completion gate unsatisfied
