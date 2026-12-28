## Purpose

Select guidance for interactive tools without assuming permission to control an application.

## ADDED Requirements

### Requirement: Bind actions to operating guidance

The router SHALL recognize desktop and browser tool namespaces and distinguish browser operations from desktop actions.

#### Scenario: Two Cua naming conventions

- **WHEN** a client uses either the hyphenated or underscored Cua Driver namespace
- **THEN** desktop operations select computer safety guidance and browser operations also select browser guidance

#### Scenario: Unrelated server

- **WHEN** a tool name merely resembles a registered namespace
- **THEN** the route does not acquire the corresponding tool-specific rules

### Requirement: Preserve role limits

The profiles SHALL constrain operator tools and preserve authorization, ownership and evidence requirements through handoffs.

#### Scenario: Tool is unavailable

- **WHEN** the required action or approved target is unavailable
- **THEN** the operator reports the missing capability without assuming a wider grant

#### Scenario: Generated catalog

- **WHEN** a role description changes
- **THEN** the generated map reflects the canonical descriptor
