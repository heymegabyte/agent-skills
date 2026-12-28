## Purpose

Report the latest GitHub Actions run for the checked-out commit with bounded waiting and explicit verification failures.

## ADDED Requirements

### Requirement: Verify the current commit

The checker SHALL select the latest run for local HEAD and verify returned identifiers. Failed commands and malformed results SHALL fail verification.

#### Scenario: Unrelated green run

- **WHEN** the result references another commit or changes run ID during polling
- **THEN** verification exits nonzero

### Requirement: Bound waiting and preserve machine output

The checker SHALL limit waiting to five minutes and produce a metadata envelope for JSON status results including an optional CLI skip.

#### Scenario: Pending at the deadline

- **WHEN** the selected run remains pending until the wait deadline
- **THEN** verification reports a timeout and exits nonzero

#### Scenario: Missing optional CLI

- **WHEN** GitHub CLI is missing in JSON mode
- **THEN** the checker reports a skip with exit zero
