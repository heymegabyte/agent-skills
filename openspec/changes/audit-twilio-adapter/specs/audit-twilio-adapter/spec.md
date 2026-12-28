## Purpose

Keep generated operations bound to their declared resource paths.

## ADDED Requirements

### Requirement: Validate path arguments before interpolation

Generated clients and tools SHALL reject missing, blank, dot-only traversal segments and malformed Unicode before dispatching a request.

#### Scenario: Invalid identifier

- **WHEN** a caller supplies a single or double period in an identifier
- **THEN** the adapter reports invalid input without contacting the provider.

#### Scenario: Encoded identifier

- **WHEN** a valid identifier contains a slash or percent sign
- **THEN** the adapter encodes the value as one component and preserves the declared verb and route.
