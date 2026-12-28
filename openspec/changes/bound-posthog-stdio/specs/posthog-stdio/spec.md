## Purpose

Bound the size and duration of PostHog requests and responses, validate scope before dispatch and keep credentials out of failures.

## ADDED Requirements

### Requirement: Bound and validate PostHog calls

The adapter SHALL validate argument bytes and configuration before dispatch and enforce the response budget until the body completes.

#### Scenario: Large multibyte values

- **WHEN** encoded arguments exceed 64 KiB or a response exceeds 1 MiB
- **THEN** return a tool error without partial success

#### Scenario: Invalid configuration

- **WHEN** the key or selected scope is missing or the origin is invalid
- **THEN** reject the call locally without disclosing credentials

#### Scenario: Partial writes

- **WHEN** the caller submits an insight or modifies a flag
- **THEN** send validated content and keep query and path fields out of the request body
