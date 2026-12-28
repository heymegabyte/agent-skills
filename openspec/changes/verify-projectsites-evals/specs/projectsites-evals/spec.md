## Purpose

Exercise each ProjectSites tool offline to verify request order, site identifiers and the distinction between failed provisioning and previews.

## ADDED Requirements

### Requirement: Discovery and dispatch

The package SHALL exercise each advertised tool using an offline client, reject duplicate case identifiers and verify the ordered request trace.

#### Scenario: An encoded site ID

- **WHEN** a site ID contains a slash and a space
- **THEN** the deletion preview and confirmed request show the same encoded path and log queries contain only pagination

### Requirement: Error propagation

The MCP adapter SHALL report failed provisioning using an error result while leaving reviewable plans and successful listings distinguishable.

#### Scenario: The CLI exits unsuccessfully

- **WHEN** the local fixture exits with a nonzero status
- **THEN** the client receives a tool error carrying the structured failure detail
