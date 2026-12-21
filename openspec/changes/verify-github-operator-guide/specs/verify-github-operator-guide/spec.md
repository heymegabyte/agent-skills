## Purpose

Provide a reproducible GitHub operator guide that separates local tool discovery from live repository authorization.

## ADDED Requirements

### Requirement: Describe the shipped server

The guide SHALL identify active protections and avoid implying that discovery proves access or that an optional integration is running.

#### Scenario: Operator connects a client

- **WHEN** an operator follows the guide
- **THEN** they can check tool names and test a read request without embedding a credential in registration files

#### Scenario: Operator switches variants

- **WHEN** an operator migrates from the base server
- **THEN** both source directories remain available for registry checks and rollback
