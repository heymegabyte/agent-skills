## Purpose

Fail closed on protected generated tools and isolate HTTP identity between callers.

## ADDED Requirements

### Requirement: Explicit destructive permission

Hardened generated servers SHALL classify DELETE operations and destructive identifier tokens before dispatch. Only the exact string true or an exact trimmed allowlist entry SHALL authorize a classified call.

#### Scenario: A false flag is set

- **WHEN** a client requests a protected operation with ALLOW_DESTRUCTIVE set to false and no matching allowlist entry
- **THEN** the handler returns DESTRUCTIVE_BLOCKED without contacting the provider

#### Scenario: A named operation is permitted

- **WHEN** the operator explicitly permits one exact identifier
- **THEN** sibling operations remain blocked

### Requirement: Worker isolation

Generated HTTP servers SHALL reject missing configuration and invalid origins, authenticate each MCP request and scope provider credentials to the current request.

#### Scenario: Multiple requests have separate credentials

- **WHEN** two valid client requests use distinct upstream API key bindings
- **THEN** each upstream request uses only its own key and process state is unchanged
