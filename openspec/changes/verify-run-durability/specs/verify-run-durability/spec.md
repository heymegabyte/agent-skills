## Purpose

Keep orchestration checkpoints usable for recovery and distinguish a visible snapshot from one confirmed durable by the filesystem.

## ADDED Requirements

### Requirement: Validate evidence and confirm snapshot publication

The writer SHALL reject blank checkpoint references and verify task evidence against the run before resuming.

#### Scenario: Invalid evidence

- **WHEN** a task supplies only whitespace as evidence or the run omits a recorded task reference
- **THEN** the invalid checkpoint or recovered state is rejected

#### Scenario: Directory synchronization fails after publication

- **WHEN** a POSIX writer cannot flush the directory after replacing the snapshot
- **THEN** it reports uncertain durability and leaves the published state available for an identical retry
