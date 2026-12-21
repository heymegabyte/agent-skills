## Purpose

Make generated clients honor their published API contracts and handle failures without exposing request or response data.

## ADDED Requirements

### Requirement: Standalone generated API clients

The forge SHALL generate standalone clients whose declared input, response and path contracts match their runtime behavior for supported operations.

#### Scenario: Generated fixture

- **WHEN** a schema uses local references, required inputs, multiple success codes, form data, binary responses and an identifier colliding with a helper
- **THEN** the generated output compiles and handles those contracts without live network requests

#### Scenario: Published snapshots

- **WHEN** a maintainer validates the eight checked-in clients
- **THEN** every exported alias resolves, each operation makes a single expected offline request and the common transport matches the source template

#### Scenario: Response handling

- **WHEN** a response is empty, JSON, text, binary, malformed or unsuccessful
- **THEN** callers receive the documented representation or a failure without exposing raw response content or request parameters
