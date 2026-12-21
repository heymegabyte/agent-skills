## Purpose

Check documentation links against the files and layout that new projects actually receive.

## ADDED Requirements

### Requirement: Installed link resolution

The validator SHALL check local links between packaged loop documents in the flat layout that a new project receives.

#### Scenario: A shared document references a template

- **WHEN** the referenced template is declared and present
- **THEN** its sibling link passes in the shared document

#### Scenario: A checkout masks an invalid destination

- **WHEN** only a checkout file, project note or source-relative directory traversal supplies a target
- **THEN** validation reports the link as broken

#### Scenario: Invalid input

- **WHEN** the manifest is malformed or a URL cannot be parsed
- **THEN** validation fails with a file-specific message and no traceback
