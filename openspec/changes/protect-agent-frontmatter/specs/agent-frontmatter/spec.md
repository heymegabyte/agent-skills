## Purpose

Synchronize selected agent metadata without modifying instructions or unrelated settings.

## ADDED Requirements

### Requirement: Scoped profile edits

The synchronizer SHALL preview changes and restrict applied edits to approved frontmatter keys.

#### Scenario: Markdown contains a field example

- **WHEN** a source supplies a key missing from the destination header
- **THEN** insert the value in the header and preserve every byte after the closing delimiter

#### Scenario: Invalid profile

- **WHEN** any matching profile is malformed or linked outside its approved root
- **THEN** reject the batch before applying planned changes
