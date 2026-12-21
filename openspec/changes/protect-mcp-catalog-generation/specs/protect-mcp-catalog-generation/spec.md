## Purpose

Protect operator-written guides and report only verifiable local MCP inventory evidence.

## ADDED Requirements

### Requirement: Validate before generation

The CLI SHALL reject invalid suite files and ambiguous server or output paths before replacing any file.

#### Scenario: Ambiguous evaluation

- **WHEN** two suites repeat a case ID or a file identifies a different server
- **THEN** generation fails and preserves the existing registry and guides

#### Scenario: Guide ownership

- **WHEN** a handwritten guide mentions the generator or includes an example marker
- **THEN** the CLI declines to replace the file

#### Scenario: Linked destination

- **WHEN** a target is a symbolic link
- **THEN** checking and generation both fail without writing through the link

#### Scenario: Check only

- **WHEN** a generated output is stale
- **THEN** check mode reports drift without creating or replacing outputs
