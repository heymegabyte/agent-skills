## Purpose

Keep requirement evidence local to each project and ensure CLI tests observe actual command results.

## ADDED Requirements

### Requirement: Distinguish absent and invalid ledger paths

The CLI SHALL reject linked ledger directories and nonregular ledger files before reading or publishing. An absent ledger SHALL retain its empty report.

#### Scenario: Missing link target

- **WHEN** the ledger is a dangling symbolic link
- **THEN** coverage exits with code 1 without printing a passing report

#### Scenario: Redirected directory

- **WHEN** either project metadata directory is a symbolic link
- **THEN** the command fails without changing the linked directory

### Requirement: Verify requirement outcomes

The CLI tests SHALL check setup and mutation statuses and distinguish uncovered active requirements from closed ones.

#### Scenario: Blocked and in-progress requirements

- **WHEN** an uncovered must is blocked or in progress
- **THEN** coverage identifies the requirement and returns code 2 until covered or closed
