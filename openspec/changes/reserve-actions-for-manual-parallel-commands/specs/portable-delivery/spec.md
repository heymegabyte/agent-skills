## Purpose

Keep routine delivery checks independent of GitHub Actions while reserving manual dispatch for explicitly authorized parallel work.

## ADDED Requirements

### Requirement: Portable checks and exceptional manual dispatch

The portable policy SHALL keep normal automation independent of GitHub Actions.

#### Scenario: A verified change is ready for release

- **WHEN** a project requires tests, audits, deployment checks or scheduled monitoring
- **THEN** execute them locally or on approved independent runners and preserve the evidence
- **AND** block release if an applicable required result is missing or failed

#### Scenario: An agent needs exceptional parallel execution

- **WHEN** an authorized AI agent explicitly initiates a bounded manual parallel command
- **THEN** only a manual workflow dispatch may be used and routine operation remains independent
