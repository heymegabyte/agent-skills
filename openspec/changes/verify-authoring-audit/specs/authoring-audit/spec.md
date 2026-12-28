## Purpose

Help authors find dependency cycles, missing targets and evaluation gaps across the full skill and rule catalog.

## ADDED Requirements

### Requirement: Verify authoring dependency metadata

The authoring audit SHALL check every top-level skill and rule, use router identifiers and return a complete report before setting CI failure status.

#### Scenario: A skill and rule form a cycle

- **WHEN** a skill and rule reference each other with quoted YAML entries
- **THEN** the report identifies the cycle and CI exits with status 1

#### Scenario: A graph cannot be verified

- **WHEN** a dependency target is missing or metadata is malformed
- **THEN** CI fails and the graph status records the incomplete check

#### Scenario: An evaluation path has the wrong type

- **WHEN** an evaluation directory is a regular file and no evaluation JSON file exists
- **THEN** the report includes an advisory without failing CI
