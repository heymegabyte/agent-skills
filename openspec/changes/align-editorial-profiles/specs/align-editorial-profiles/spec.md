## Purpose

Protect private inputs and ensure editorial claims can be traced to verified evidence.

## ADDED Requirements

### Requirement: Separate evidence from action

Each profile SHALL preserve uncertainty and limit editing or communication to authorized activities.

#### Scenario: First release

- **WHEN** a repository has verified complete history and no prior release
- **THEN** the draft considers the root commit and breaking changes in commit bodies

#### Scenario: Unconfirmed customer report

- **WHEN** evidence cannot reproduce a customer report
- **THEN** the dispatcher provides a redacted handoff without claiming resolution or sending a reply

#### Scenario: Pending experiment

- **WHEN** results or approval are missing
- **THEN** the report distinguishes hypotheses and pending actions from measured outcomes
