## Purpose

Protect internal jobs and delegated provider actions by checking the intended application, identity and authority for each request.

## ADDED Requirements

### Requirement: Separate Access identities

Guides SHALL require an application-specific audience and distinguish human from service identities.

#### Scenario: Admin assertion sent to a service

- **WHEN** a valid admin assertion reaches the internal job
- **THEN** the job rejects its audience before any work runs

#### Scenario: Missing or malformed identity

- **WHEN** an assertion is absent, expired or lacks the required identity
- **THEN** protected handlers return an error even on local routes

### Requirement: Bind delegation to a verified subject

The MCP rule SHALL bind provider account selection to an authenticated user and authorized operation.

#### Scenario: Untrusted account selector

- **WHEN** a caller presents an arbitrary user ID with its token
- **THEN** the service ignores that ID for authentication and rejects unauthorized account access
