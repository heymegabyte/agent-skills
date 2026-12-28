## Purpose

Check portable entry points and local Markdown links even when generated API documentation qualifies for a length exception.

## ADDED Requirements

### Requirement: Validate portable skill references

The validator SHALL check skill entry points and local Markdown links in portable skills and their references, retaining the line count exception only for generated OpenAPI skills.

#### Scenario: Missing sibling guide

- **WHEN** a Markdown link with a code-formatted label names a missing sibling skill
- **THEN** the validator reports the source and missing destination and exits unsuccessfully

#### Scenario: Generated API documentation

- **WHEN** a generated API skill exceeds the line ceiling and contains an external URI and a missing relative file
- **THEN** only the missing local target fails validation

#### Scenario: Missing portable alias

- **WHEN** a portable skill directory alias has no readable SKILL.md
- **THEN** validation reports the missing entry
