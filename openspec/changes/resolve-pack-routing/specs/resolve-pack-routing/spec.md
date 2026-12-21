## Purpose

Resolve explicit pack names and active tool targets without incidental substring matches or command helpers entering prompts.

## ADDED Requirements

### Requirement: Route explicit pack names and active tools

The repository SHALL enforce the documented pack contract.

#### Scenario: Local verification

- **WHEN** the release is checked against the catalog
- **THEN** A real route excludes accidental substring matches, honors explicit names, omits command helpers and resolves every tool target.
