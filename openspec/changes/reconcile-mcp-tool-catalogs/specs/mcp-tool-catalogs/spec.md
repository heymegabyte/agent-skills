## Purpose

Verify MCP tool names, schemas and handlers from source and keep generated registries accurate without starting servers.

## ADDED Requirements

### Requirement: Verifiable static tool inventory

The catalog checks SHALL inspect the checked-in source without importing server modules, preserve published tool identities and report incomplete coverage.

#### Scenario: Separate manifests

- **WHEN** the gateway or ProjectSites server uses definitions in tools.ts
- **THEN** each named definition and its dispatch evidence are counted

#### Scenario: Invalid or ambiguous evidence

- **WHEN** a tool is duplicated, has no live handler, violates its pruning policy or has an invalid schema declaration
- **THEN** validation exits unsuccessfully and identifies the affected server and reason

#### Scenario: Repeatable documentation

- **WHEN** the registry and generated server guides are checked
- **THEN** stale counts or tool names fail validation and regeneration preserves existing live tool order
