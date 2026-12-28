## Purpose

Keep automated reuse and cleanup confined to verified pool registrations without disrupting unrelated checkouts or local work.

## ADDED Requirements

### Requirement: Verify before transitioning worktrees

The pool SHALL preserve checkouts whose current Git registration, ownership, clean state or integration cannot be verified.

#### Scenario: A registered path is reused externally

- **WHEN** a different worktree occupies the recorded path even on the original branch
- **THEN** acquire and cleanup leave the replacement untouched

#### Scenario: Local state is unsafe

- **WHEN** a checkout is locked, has hidden local changes or lacks ownership evidence
- **THEN** the pool refuses reuse and preserves it for review

### Requirement: Protect allocation metadata

The manager SHALL validate state before acting and publish local records by unique temporary file replacement under a lock.

#### Scenario: Invalid state

- **WHEN** a record contains an unexpected name or path
- **THEN** no worktree is created or retired and the original state is retained
