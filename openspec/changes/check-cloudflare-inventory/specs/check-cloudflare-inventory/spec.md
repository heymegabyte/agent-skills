## Purpose

Report unreadable MCP inventories and classify transports without printing connection values.

## ADDED Requirements

### Requirement: Report unreadable MCP inventories and classify transports without printing connection values.

The implementation SHALL report unreadable MCP inventories and classify transports without printing connection values.

#### Scenario: a config is malformed beside a valid server

- **WHEN** a config is malformed beside a valid server
- **THEN** retain the valid result, identify the failed source and exit unsuccessfully.
