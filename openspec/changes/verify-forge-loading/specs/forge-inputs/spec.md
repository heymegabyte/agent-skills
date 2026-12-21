## Purpose

Reject damaged API documents before generating files and preserve the selected parser’s diagnostics without requiring YAML for JSON inputs.

## ADDED Requirements

### Requirement: Deterministic document loading

Forge SHALL reject invalid UTF-8 and preserve errors from a selected YAML parser.

#### Scenario: Damaged document

- **WHEN** a local or remote document contains invalid UTF-8
- **THEN** generation fails before output creation

#### Scenario: Selected module fails

- **WHEN** the installed module fails at initialization or parsing
- **THEN** the CLI reports the failure without trying another provider

#### Scenario: JSON-only use

- **WHEN** a valid JSON document is supplied without YAML support
- **THEN** the generator can produce its client without resolving optional modules
