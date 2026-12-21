## Purpose

Ensure that links in a newly installed project resolve to the intended project documents and shared resources.

## ADDED Requirements

### Requirement: Resolvable template links

The validator SHALL detect missing project documents referenced by actual links and resolve shared files using the installer layout.

#### Scenario: New project

- **WHEN** a loop is initialized in an empty directory
- **THEN** its linked documents exist without creating a project backlog

#### Scenario: Unknown architecture record

- **WHEN** a template links to a nonexistent decision record
- **THEN** validation reports the missing destination while allowing literal example paths
