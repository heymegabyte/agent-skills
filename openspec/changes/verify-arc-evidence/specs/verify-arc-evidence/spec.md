## Purpose

Generate reliable evidence for comparing completed work across bounded development sessions.

## ADDED Requirements

### Requirement: Verified commit ranges

The collector SHALL resolve a committed ancestor and a fixed end revision, and fail without a report for unavailable or unrelated history.

#### Scenario: Missing baseline

- **WHEN** the starting revision cannot be resolved
- **THEN** no estimates or timestamps substitute for Git history

### Requirement: Comparable measurements

The command SHALL separate measured file changes from inferred outcomes and keep unknown metrics explicit.

#### Scenario: Binary file and missing task record

- **WHEN** a binary change appears without a task ledger
- **THEN** report the path separately from measured lines and leave the task count unknown
