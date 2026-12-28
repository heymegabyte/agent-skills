## Purpose

Provide accurate dated changelog recaps from any project directory and preserve the selected source and text in packaged and JSON output.

## ADDED Requirements

### Requirement: Accurate session history

The recap SHALL preserve a dated heading and up to five nonblank preview lines per entry, and report metadata for the selected source.

#### Scenario: Filter from a subdirectory

- **WHEN** a user asks for a date from inside a project
- **THEN** only matching entries in its root changelog appear

#### Scenario: Machine-readable output

- **WHEN** a heading or preview contains control characters, Unicode or backslashes
- **THEN** the decoded JSON preserves its original text

#### Scenario: Historical context

- **WHEN** the package is unpacked
- **THEN** its history and recap command are present and distinguish tagged snapshots from current changes
