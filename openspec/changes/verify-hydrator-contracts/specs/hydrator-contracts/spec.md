## Purpose

Preserve user intent, evidence and ownership decisions through planning without overwriting reviewed proposals.

## ADDED Requirements

### Requirement: Consistent hydration

The hydrator SHALL preserve local evidence identities and distinguish requested work from inferred decisions.

#### Scenario: Focused research

- **WHEN** a focused request explicitly requires research
- **THEN** the handoff includes research before implementation

#### Scenario: Shared capability

- **WHEN** a prompt names a reusable capability
- **THEN** ownership and its coverage dimension agree

### Requirement: Predictable output

The CLI SHALL reject conflicting options and protect previously reviewed output.

#### Scenario: Existing proposal

- **WHEN** the destination contains a different proposal
- **THEN** the export fails before writing other fixture files
