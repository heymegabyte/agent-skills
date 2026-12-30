## Purpose

Keep every specialist aligned on verifiable task ownership and authorized model routing before dispatch.

## ADDED Requirements

### Requirement: Portable assignment checks
Every client skill SHALL require at least one verified OpenSpec checklist item per Paperclip issue and restrict model work to its authorized budget and fallback boundary.

#### Scenario: A specialist receives an unlinked child
- **WHEN** the child lacks its own validated marker
- **THEN** the agent repairs or escalates the missing link before dispatch and verifies the saved task

#### Scenario: Local inference unavailable
- **WHEN** Legion lacks capacity for a local-only request
- **THEN** the agent defers without sending data to a remote classifier or fallback
