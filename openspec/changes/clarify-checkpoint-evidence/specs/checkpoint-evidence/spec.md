## Purpose

Keep handoff evidence attributable to the agent that actually persisted it across compaction.

## ADDED Requirements

### Requirement: Read-only checkpoint

The hook SHALL remind the owner to record decisions and verify persisted state without writing records itself.

#### Scenario: Repeated handoff event

- **WHEN** the same hook runs twice in a clean workspace
- **THEN** both reminders include ownership, progress, decisions, recommendations and verification
- **AND** the workspace stays unchanged
