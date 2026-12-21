## Purpose

Keep Antigravity lifecycle evidence tied to the active conversation and checkout so unrelated activity cannot imply completion.

## ADDED Requirements

### Requirement: Lifecycle result integrity

The hook SHALL dispatch supported lifecycle events and retain only valid evidence from the current conversation and worktree.

#### Scenario: Shared workspace

- **WHEN** a different conversation reports completion or invokes a tool
- **THEN** the original conversation keeps its own emission count and receives no report credit

#### Scenario: Invalid or stale input

- **WHEN** an event is malformed or the previous counter is invalid or expired
- **THEN** malformed events leave counters untouched and the next valid sequence starts from zero

#### Scenario: Workspace evidence

- **WHEN** a transient heartbeat and an adjacent untracked source file exist
- **THEN** the source file still prevents a clean result
