## Purpose

Route local requests through the same indexed skill gateway and expose only tools, entries and roles the installed catalog supports.

## ADDED Requirements

### Requirement: Local task routing

The gateway SHALL support both routing CLI commands with the same built module and SHALL advertise only the local tools in its manifest.

#### Scenario: Planning with compound terms

- **WHEN** a caller requests a PostgreSQL migration or a permission change
- **THEN** embedded words do not trigger unrelated editorial, UI or nonprofit instructions

#### Scenario: Indexed skill selection

- **WHEN** a numbered skill and nested skill share a directory
- **THEN** the numbered category recommends its own SKILL.md and supplies the indexed path for loading

#### Scenario: Catalog output

- **WHEN** the caller requests zero results or supplies an unknown role
- **THEN** zero results stay empty and unknown roles contribute no recommendations
