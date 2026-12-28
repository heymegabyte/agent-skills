## Purpose

Reuse compiled trigger patterns across prompts while immediately honoring changes to the active catalog.

## ADDED Requirements

### Requirement: Reuse compiled expressions

Repeated routing SHALL reuse compiled expressions while honoring current metadata.

#### Scenario: Trigger changed between requests

- **WHEN** a trigger is replaced in a loaded index
- **THEN** the old prompt stops matching and the new phrase is active

#### Scenario: Repeated trigger with wildcard

- **WHEN** repeated prompts match the same trigger
- **THEN** the parser reuses the compiled pattern and preserves boundaries
