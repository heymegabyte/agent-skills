## Purpose

Route browser and worker tasks to authorized hosts while keeping each task isolated and preserving its Paperclip identity and goal.

## ADDED Requirements

### Requirement: Delegate browser work

The fleet SHALL prefer browse.tools and keep browser execution off Legion.

#### Scenario: Hosted automation lacks a capability

- **WHEN** a task requires an authorized interactive session
- **THEN** select an eligible desktop outside Legion and preserve scope.

### Requirement: Isolate worker execution

Every task SHALL retain its Paperclip identity and use a private clone with scoped runtime secrets.

#### Scenario: Missing route

- **WHEN** an alias or project mapping is absent
- **THEN** block execution and report the missing dependency without copying credentials.

### Requirement: Preserve Paperclip goals

A new issue MUST carry the mapped goal when specified. Updates MUST preserve existing goals and stop on known hidden issues or conflicting assignments.

#### Scenario: Goal conflict

- **WHEN** the issue readback contains a different goal from the project mapping
- **THEN** stop synchronization without overwriting its assignment
