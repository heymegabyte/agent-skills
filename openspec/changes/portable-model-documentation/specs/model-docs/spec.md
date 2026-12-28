## Purpose

Generate portable model documentation with valid references and ensure only explicit schema metadata marks a type as deprecated.

## ADDED Requirements

### Requirement: Render portable documentation

Generated descriptions SHALL use valid local type references and provider-specific absolute documentation destinations.

#### Scenario: Retired type

- **WHEN** a schema has explicit deprecation metadata
- **THEN** the generated type carries one editor-visible deprecation notice

#### Scenario: Standalone prose tag

- **WHEN** prose contains a standalone documentation tag
- **THEN** it remains descriptive text and cannot change the declaration metadata
