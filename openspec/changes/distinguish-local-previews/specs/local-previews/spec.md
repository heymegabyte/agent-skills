## Purpose

Keep unsent analytics previews distinct from delivery and represent missing usage measurements as unknown.

## ADDED Requirements

### Requirement: Represent uncertainty

Local previews SHALL identify unsent work and preserve unknown usage.

#### Scenario: Usage absent

- **WHEN** no consumption measurement is available
- **THEN** both status paths return an unknown balance and no healthy alert

#### Scenario: Invalid event

- **WHEN** a supplied event name violates the documented constraints
- **THEN** the tool rejects the preview without renaming or sending the event
