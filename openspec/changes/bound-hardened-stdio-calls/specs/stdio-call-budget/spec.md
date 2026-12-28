## Purpose

Bound tool attempts across all handlers of a single hardened stdio server without changing provider permissions.

## ADDED Requirements

### Requirement: Enforce a configured rolling budget

Each hardened stdio process SHALL accept an optional positive integer minute limit, enforce it before dispatch, and return a local tool error with a retry delay when full.

#### Scenario: Burst across tools

- **WHEN** a new call would exceed the configured window
- **THEN** the server returns LOCAL_RATE_LIMITED without contacting the provider or extending the window

#### Scenario: Recovery

- **WHEN** the oldest admitted attempt reaches sixty seconds
- **THEN** a new attempt can occupy that slot

#### Scenario: Invalid setting

- **WHEN** the setting is present outside the supported syntax or bounds
- **THEN** initialization fails without disclosing the supplied value

#### Scenario: No configuration

- **WHEN** the setting is absent
- **THEN** no local rate restriction applies
