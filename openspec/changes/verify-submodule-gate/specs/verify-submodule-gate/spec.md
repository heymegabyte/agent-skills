## Purpose

Ensure the numbered skill submodule gate reports only fully inspected inventories.

## ADDED Requirements

### Requirement: Complete local inventory

The gate SHALL require a nonempty set of local numbered categories and a readable regular manifest for each.

#### Scenario: Incomplete input

- **WHEN** a category or manifest is redirected, absent or unreadable
- **THEN** exit two without emitting partial JSON

#### Scenario: Invalid arguments

- **WHEN** unsupported or repeated flags are supplied
- **THEN** exit two with usage guidance

### Requirement: Local submodule alignment

The gate SHALL preserve human and JSON output for complete scans.

#### Scenario: Missing or linked module

- **WHEN** a declared Markdown module is missing, redirected or a directory
- **THEN** report drift with the expected path and exit one

#### Scenario: All declarations resolve

- **WHEN** all declared modules are regular local files
- **THEN** report the full skill and declaration counts and exit zero
