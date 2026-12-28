## Purpose

Keep the manual prompt library discoverable, portable and safe to apply to a selected repository.

## ADDED Requirements

### Requirement: Manual prompt fidelity

Each numbered workflow SHALL expose one complete reusable block and the index SHALL account for specialized prompts.

#### Scenario: A user copies the repair instructions

- **WHEN** the fenced block is extracted
- **THEN** it includes failure reproduction, process status and regression verification

#### Scenario: An audit has incomplete evidence

- **WHEN** the scope includes a possible cleanup or release with missing checks
- **THEN** the prompt preserves unknown work and reports the missing evidence before any consequential action
