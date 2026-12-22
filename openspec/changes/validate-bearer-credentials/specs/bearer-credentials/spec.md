## Purpose

Accept only authorization values suitable for the selected scheme before reuse or dispatch.

## ADDED Requirements

### Requirement: Validate credentials before reuse

Messaging adapters SHALL require string credentials and OAuth helpers SHALL reject access tokens that cannot form a Bearer header.

#### Scenario: Invalid pair during rotation

- **WHEN** a supplied key secret is a number and a fallback token exists
- **THEN** the adapter rejects the pair without a request

#### Scenario: Malformed issuer response

- **WHEN** an access token contains an embedded padding character
- **THEN** the helper rejects it and the next call can fetch a valid token

#### Scenario: Padded bearer value

- **WHEN** a valid token has trailing padding and the key pair is absent
- **THEN** the adapter preserves the token exactly
