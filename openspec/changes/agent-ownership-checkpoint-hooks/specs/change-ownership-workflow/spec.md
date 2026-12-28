## Purpose

Keep one agent accountable for each change across concurrent sessions, checkpoints and handoffs. Verify that repeated setup preserves ownership.

## ADDED Requirements

### Requirement: Checkpoint hooks reinforce change ownership

The system SHALL provide bounded, idempotent, recursion-safe hooks that reinforce the change-ownership invariant at session start, before dispatch, at phase boundaries, before compaction/handoff, and before completion, using each agent's supported event names.

#### Scenario: Pre-compaction preserves ownership state

- **WHEN** a session approaches compaction or an explicit handoff
- **THEN** the read-only hook reminds the owner to record ownership, progress, decisions and new recommendations
- **AND** the owner verifies the saved records before handing off work

#### Scenario: Hook installation is idempotent

- **WHEN** the hook installer runs twice
- **THEN** no duplicate hook handler is registered
