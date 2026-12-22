## Purpose

Prevent a prior release or configured client from establishing present authority.

## ADDED Requirements

### Requirement: Scope deployment evidence to a specific run

The guides SHALL distinguish historical observations, authorized operations and verified outcomes.

#### Scenario: An operator resumes the migration

- **WHEN** the operator reads the checkpoint
- **THEN** the September release is dated and the operator can identify which current checks are required without placing credentials in a sandbox

#### Scenario: A successful page serves an older release

- **WHEN** the documented verifier receives a healthy response carrying a stale revision
- **THEN** verification fails even if the homepage returns HTTP 200
