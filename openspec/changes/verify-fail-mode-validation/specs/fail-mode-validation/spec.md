## Purpose

Let maintainers preview safe edits, preserve calls that consume results and distinguish unresolved findings from incomplete scans.

## ADDED Requirements

### Requirement: Reliable fail-mode outcomes

The validator SHALL report only eligible edits in previews, preserve result consumers and return zero after fixing only when no findings remain.

#### Scenario: Mixed findings

- **WHEN** one standalone call and one result consumer appear together
- **THEN** only the standalone call changes and the final exit code is 1

#### Scenario: Scan cannot complete

- **WHEN** the configured root is missing or a selected source cannot be parsed
- **THEN** the validator returns 2 and reports an error

#### Scenario: Preview

- **WHEN** dry run and fix are supplied together
- **THEN** files remain unchanged and the preview counts only supported edits
