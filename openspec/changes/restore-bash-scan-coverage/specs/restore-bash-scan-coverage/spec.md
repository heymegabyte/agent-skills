## Purpose

Keep Bash helper inputs unambiguous and distinguish observed results from planned work.

## ADDED Requirements

### Requirement: Bounded plugin cleanup

The helper SHALL reject unknown arguments before mutation and operate only on stale matching directories within the real plugin cache.

#### Scenario: Preview

- **WHEN** a dry run finds an old temporary directory
- **THEN** the directory remains and the report distinguishes candidates from deleted items

#### Scenario: Invalid arguments

- **WHEN** a caller misspells the preview option
- **THEN** the command fails without removing files

### Requirement: OAuth input parsing

The helper SHALL reject malformed client identifiers and retain a separate provider argument for set operations.

#### Scenario: Control character

- **WHEN** the decoded client identifier contains a control character
- **THEN** verification fails without exposing the response
