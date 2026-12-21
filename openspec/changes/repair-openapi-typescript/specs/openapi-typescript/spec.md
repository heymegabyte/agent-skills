## Purpose

Generate strict TypeScript clients that resolve OpenAPI references, avoid naming collisions and encode each URL parameter correctly.

## ADDED Requirements

### Requirement: Local OpenAPI client generation

The skill generator SHALL emit strict TypeScript for supported OpenAPI operations and bind all URL placeholders.

#### Scenario: A component name conflicts with an operation alias

- **WHEN** a local component and an operation alias share a name
- **THEN** the generated types compile and the client references the correct declaration

#### Scenario: A request uses a referenced parameter

- **WHEN** an operation inherits a local path parameter and overrides a query parameter
- **THEN** the client encodes the path value once and preserves the query at the configured base URL
