## Purpose

Reuse OAuth tokens only for the matching authorization context and prevent late responses from reviving invalidated credentials.

## ADDED Requirements

### Requirement: Isolate OAuth access tokens

Caches SHALL reuse only valid tokens for the selected credential, endpoint and authorization parameters.

#### Scenario: Credential or scope changes

- **WHEN** the same client selects another scope or rotates credentials
- **THEN** a prior access token cannot satisfy the new request

#### Scenario: Invalidation during a fetch

- **WHEN** an earlier response arrives after invalidation
- **THEN** the old response cannot replace the newer cached token

#### Scenario: Malformed or failed response

- **WHEN** token exchange fails or returns invalid data
- **THEN** reject unusable tokens and omit provider response bodies from diagnostics
