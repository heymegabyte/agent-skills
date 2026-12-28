## Purpose

Validate review inputs before scoring or replay and replace snapshots through private exclusive files.

## ADDED Requirements

### Requirement: Validate review inputs before scoring or replay and replace snapshots through private exclusive files.

The implementation SHALL validate review inputs before scoring or replay and replace snapshots through private exclusive files.

#### Scenario: a review includes missing array elements or a non-string timestamp

- **WHEN** a review includes missing array elements or a non-string timestamp
- **THEN** it cannot promote work or certify convergence
