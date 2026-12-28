## Purpose

Keep concurrent ownership transfers from overwriting an accepted handoff or leaving an unreadable record.

## ADDED Requirements

### Requirement: Serialize owner transitions

The CLI SHALL validate the current owner under a per-change guard and publish a transfer without truncating the visible record.

#### Scenario: Overlapping transitions

- **WHEN** two transfers use the same initial owner and different successors
- **THEN** only one succeeds and its handoff remains readable

#### Scenario: Invalid state

- **WHEN** the record names another change or a required argument is blank
- **THEN** the CLI refuses to modify the record

#### Scenario: Contended change

- **WHEN** a mutation guard remains in place
- **THEN** the command returns a refusal without removing another writer's guard
