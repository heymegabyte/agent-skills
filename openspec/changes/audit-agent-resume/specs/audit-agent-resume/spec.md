## Purpose

Display progress from one validated file without allowing recorded text to control the terminal.

## ADDED Requirements

### Requirement: Validate resume evidence before rendering

The reader SHALL fail without printing progress if the file or record fails validation.

#### Scenario: Untrusted path

- **WHEN** the requested filename is a symlink
- **THEN** reject it without displaying its target contents.

#### Scenario: Valid input with controls

- **WHEN** a task contains a newline or escape sequence
- **THEN** show it as escaped data on one line.
