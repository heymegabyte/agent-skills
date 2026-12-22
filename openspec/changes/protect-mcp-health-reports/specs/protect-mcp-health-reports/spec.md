## Purpose

Keep transport checks useful without exporting private endpoint configuration.

## ADDED Requirements

### Requirement: Limit health report data

The CLI SHALL emit only server identifiers, transport types, status values and bounded diagnostic messages.

#### Scenario: Private configuration

- **WHEN** a configured command, argument, environment variable or endpoint contains a private value
- **THEN** neither renderer includes those fields or values on success or failure

#### Scenario: Unsafe display text

- **WHEN** a server label includes terminal controls or line separators
- **THEN** the table displays exactly one safe row per server

#### Scenario: Unexpected network error

- **WHEN** an exception includes an unrecognized code
- **THEN** the result reports a generic connection failure without copying the exception
