## Purpose

Help operators distinguish a genuinely absent RTK input from unreadable, ambiguous or unsafe diagnostic evidence.

## ADDED Requirements

### Requirement: Diagnostic claims require usable evidence

Selected probes SHALL distinguish absent evidence from failed reads and reject ambiguous sources.

#### Scenario: Historical gateway revision

- **WHEN** the graph manifest cannot be read
- **THEN** omit it only if a successful tree lookup proves it was absent

#### Scenario: Conflicting filter entries

- **WHEN** a listing names the selected filter more than once
- **THEN** withhold trust even if the first digest matches

#### Scenario: Disabled plugin

- **WHEN** a gateway configuration excludes the managed plugin
- **THEN** withhold aligned status even if paths match

#### Scenario: Unsafe inputs

- **WHEN** a selected input is a pipe or a private transcript has another link
- **THEN** return a failed probe without waiting for data or disclosing file contents
