## Purpose

Keep historical scores separate from live maintenance and verify each authorized improvement before starting another round.

## ADDED Requirements

### Requirement: Complete audit inputs

The controller SHALL validate all 15 explicitly supplied ideas before requesting authorization and reject undecodable report inputs.

#### Scenario: Missing position after a qualifying idea

- **WHEN** a round has a missing or inherited array entry
- **THEN** authorization, application and verification callbacks remain untouched

#### Scenario: Invalid report bytes

- **WHEN** either command reads malformed UTF-8 inside otherwise valid JSON
- **THEN** it exits with status 2 and emits no report

### Requirement: Consistent verification observations

The controller SHALL record the same normalized observation it checked for a change.

#### Scenario: A verification field changes when reread

- **WHEN** a verification callback supplies an observation through a getter
- **THEN** the controller reads the field once and records the validated text
