## Purpose

Check documentation totals and manifest paths against tracked files and report every discrepancy independently of local temporary files.

## ADDED Requirements

### Requirement: Documentation totals reflect tracked files

The count checker SHALL validate every guarded total, category row, routing count, checklist item and manifest path independently of JSON formatting and untracked files.

#### Scenario: Count drift or missing source

- **WHEN** an entry claim is stale, the input is unavailable or the manifest is invalid
- **THEN** the command fails and JSON mode emits a parseable report containing the reasons

#### Scenario: Clean checkout with temporary files

- **WHEN** the tracked catalog matches all stated totals and extra untracked notes exist
- **THEN** the shell command passes from any working directory
