## Purpose

Generate consistent skill clients and tools from OpenAPI operations while preserving existing files and the outcomes of audited calls.

## ADDED Requirements

### Requirement: Faithful operation discovery

The generator SHALL resolve local Path Item references, ignore extensions and substitute required server defaults and repeated path parameters consistently across skill and MCP output.

#### Scenario: Shared route definition

- **WHEN** a referenced operation has repeated placeholders and a templated root server
- **THEN** its client and tool construct the same URL and its command documents both substitutions

#### Scenario: Invalid source

- **WHEN** a source has a cyclic or unresolved Path Item reference, an unsupported version or an invalid target option
- **THEN** the CLI fails before generating files

### Requirement: Distinct tool identity

A generated MCP catalog SHALL assign distinct fallback names without hiding explicitly named operations.

#### Scenario: Slugs collide

- **WHEN** different path strings collapse to the same slug and one name is already reserved
- **THEN** both generated tools keep distinct names in the listing, README and dispatch
