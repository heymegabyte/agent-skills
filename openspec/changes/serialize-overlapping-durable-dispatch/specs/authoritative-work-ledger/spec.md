# authoritative-work-ledger Specification

## Purpose

Defines durable ownership, checkpoint, and integration evidence for resumable agent work.

## ADDED Requirements

### Requirement: Active dispatches have disjoint owned paths

The durable ledger SHALL prevent distinct running tasks in the same run from owning identical paths or an ancestor and its descendant.

#### Scenario: Resume encounters a conflicting brief

- **WHEN** a pending task claims a path covered by a running task
- **THEN** recovery retains it as pending and continues with independent tasks

#### Scenario: The previous owner finishes

- **WHEN** the earlier task records completion and the waiting task is ready
- **THEN** the dispatcher can assign the path to the waiting task
