## Purpose

Distinguish files present at integration from evidence added later so historical task records remain auditable.

## ADDED Requirements

### Requirement: Compare recorded paths with Git objects

The archived ledger regression suite SHALL distinguish original paths from supplemental files at later revisions.

#### Scenario: a task cites a later file

- **WHEN** a recorded path is missing at integration
- **THEN** identify the exact discrepancy and verify the supplemental revision separately.

#### Scenario: unexplained discrepancy

- **WHEN** a file disappears outside the recorded discrepancy set
- **THEN** fail the check with the task identity.
