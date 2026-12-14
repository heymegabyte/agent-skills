## ADDED Requirements

### Requirement: Test graph bindings against the canonical policy

Graph binding fixtures SHALL load the current policy version from the repository for valid checkpoint tests and independently verify that mismatched checkpoints fail closed.

#### Scenario: Policy revision advances

- **WHEN** the repository policy version changes
- **THEN** the adapter and live canary construct valid checkpoints with the revised version without changing a fixture literal

#### Scenario: A valid state carries a different checkpoint policy

- **WHEN** binding a checkpoint recorded under a different policy
- **THEN** the command fails with a policy mismatch and emits no binding
