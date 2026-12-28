## Purpose

Make monitor activation explicit and its reports attributable.

## ADDED Requirements

### Requirement: Scoped monitoring

The plugin SHALL ship supported monitor entries with matching skill names and SHALL limit activity to the selected project and target.

#### Scenario: Absent opt-in

- **WHEN** a skill runs without a matching monitor and project selection
- **THEN** no development or remote command starts

#### Scenario: Unavailable provider

- **WHEN** a status query fails or returns incomplete data
- **THEN** the monitor reports an observation failure without claiming the service failed

#### Scenario: Noisy local output

- **WHEN** a local tool emits sensitive or repeated text
- **THEN** only bounded category messages reach the monitor stream
