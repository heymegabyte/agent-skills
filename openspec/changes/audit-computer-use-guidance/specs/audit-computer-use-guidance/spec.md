## Purpose

Guide authorized browser and native automation while protecting user sessions, private data and existing work.

## ADDED Requirements

### Requirement: Bound and verify computer actions

The guide SHALL distinguish available tools from granted permissions and require evidence for reported outcomes.

#### Scenario: Select a surface

- **WHEN** a task involves web testing, a signed-in session or a native application
- **THEN** the guide identifies the relevant route and permission boundary

#### Scenario: Uncertain action

- **WHEN** a dialog appears, focus changes or a write lacks confirmation
- **THEN** the guide calls for inspection before further input and preserves an unverified outcome until reconciled

#### Scenario: Evidence review

- **WHEN** an operator reports completion
- **THEN** the guide distinguishes visual evidence from functional checks and limits retention to sanitized task evidence
