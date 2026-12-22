## Purpose

Help readers find the governing instructions in either layout and recognize the scope of operating rules before applying them.

## ADDED Requirements

### Requirement: Guidance entry points

Shared guidance SHALL identify how to reach the operating constitution and when the reviewed rules apply.

#### Scenario: Project initialization

- **WHEN** a reader opens the seed before or after installation
- **THEN** the documented source and installed paths resolve to the same constitution in a newly initialized project and both README links are clickable

#### Scenario: Operating rule selection

- **WHEN** an operator scans the affected rules
- **THEN** each title leads into a short explanation of the task or decision

### Requirement: Mirror spacing

The mirror generator SHALL separate its source links from the skill body with one blank line in both layouts while preserving meaningful indentation.

#### Scenario: Leading blank lines in the source

- **WHEN** a source body starts with blank lines followed by indented content
- **THEN** both generated layouts retain the original indentation without duplicate blank lines
