## Purpose

Restrict manually dispatched validation to reviewed, read-only checks that cannot publish releases or update instructions.

## ADDED Requirements

### Requirement: Manual validation boundary

The workflow SHALL accept only manual dispatch and run fixed validation commands with read-only repository access. Publishing and instruction writes SHALL remain independent of Actions.

#### Scenario: Authorized exceptional dispatch

- **WHEN** an authorized operator dispatches checks at a reviewed revision
- **THEN** the checks run without publication credentials, release actions or repository writes

#### Scenario: Policy regression

- **WHEN** an automatic event, write grant, release command or missing required check appears
- **THEN** the offline policy test fails before dispatch
