## Purpose

Retrieve approved editorial revisions through the selected renderer without invoking legacy publishing operations or mixing builds.

## ADDED Requirements

### Requirement: Retired bulk entry point

Direct execution SHALL exit with status 78 without inspecting or modifying repositories.

#### Scenario: Legacy command

- **WHEN** a caller requests a bulk run, a single host or no arguments
- **THEN** no theme module loads and no article, legacy content or manifest changes

### Requirement: Read only confirmed revisions

The adapter SHALL expose only the exact released revision linked to the requested site and approval.

#### Scenario: Mismatch

- **WHEN** any binding or artifact differs or the caller has only metadata
- **THEN** the adapter fails before returning content
- **AND** a valid release preserves its original author, evidence and revision
