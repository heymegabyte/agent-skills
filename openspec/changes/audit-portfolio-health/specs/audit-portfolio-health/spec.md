## Purpose

Preserve trustworthy portfolio health observations when individual inputs fail.

## ADDED Requirements

### Requirement: Compatible observer output

The observer SHALL support explicit JSON rendering for the estate doctor and keep existing defaults.

#### Scenario: Explicit JSON

- **WHEN** the caller supplies `--json` with local-only collection
- **THEN** the report is JSON and no GitHub request is needed

### Requirement: Isolated observations

The observer SHALL ignore unsafe receipts, count each source identity once and retain only matching workflow links.

#### Scenario: Mixed history

- **WHEN** linked, oversized, malformed or repeated receipts accompany legitimate turns
- **THEN** distinct valid runs determine the ten-entry history and failure streak

#### Scenario: Partial evidence

- **WHEN** unsupported metadata, a malformed workflow observation or unreadable command output occurs
- **THEN** valid independent evidence remains available without echoing invalid values
