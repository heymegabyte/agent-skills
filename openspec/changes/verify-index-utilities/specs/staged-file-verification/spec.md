## Purpose

Check the proposed Git changes without mutating the checkout or contacting credential providers.

## ADDED Requirements

### Requirement: Staged blob verification

Both utilities SHALL inspect changed regular index entries and preserve pending working edits.

#### Scenario: Partial staging

- **WHEN** the staged data differs from the working file
- **THEN** the tool receives the staged bytes and leaves both versions unchanged

#### Scenario: Secret finding or failed detector

- **WHEN** the scanner finds a candidate or does not produce a usable report
- **THEN** the check fails without printing secret values or attempting installation

#### Scenario: Deletion only

- **WHEN** the selected changes have no regular file content to check
- **THEN** no tool scans unrelated files
