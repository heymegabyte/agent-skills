## Purpose

Preserve API input structure and media types when translating tool arguments into HTTP paths, queries and bodies.

## ADDED Requirements

### Requirement: preserve HTTP input shape

Generated handlers SHALL encode each value in the correct path, query or request body and preserve the declared media type.

#### Scenario: body sent as root

- **WHEN** an operation accepts a referenced object, array or primitive through the body argument
- **THEN** the request contains that value at the root and excludes URL arguments.

#### Scenario: provider encoding

- **WHEN** the caller uses an indexed query, form or multipart operation
- **THEN** nested values retain their structure and GET requests carry no body.
