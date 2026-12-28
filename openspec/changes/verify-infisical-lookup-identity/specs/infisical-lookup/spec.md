## Purpose

Prevent a different or hidden shared secret from being reported as a confirmed provider value.

## ADDED Requirements

### Requirement: Validate lookup context

The provider SHALL validate its destination before authentication and require a matching, visible shared secret on the direct API.

#### Scenario: Invalid configuration

- **WHEN** the configured origin fails enrollment validation or the transport is unknown
- **THEN** lookup fails before authentication

#### Scenario: Unconfirmed value

- **WHEN** a direct response omits its identity, names a different key or marks the value hidden
- **THEN** lookup fails without returning the value or selecting a local substitute

#### Scenario: Visible value

- **WHEN** the provider confirms the requested shared key and a visible string
- **THEN** the value is preserved exactly
