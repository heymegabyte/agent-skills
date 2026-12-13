## ADDED Requirements

### Requirement: Standalone tracing

Standalone MCP tracing SHALL establish cloud delivery independently from worker socket health.

#### Scenario: The socket answers but the matching trace cannot be read back

- **WHEN** the socket answers but the matching trace cannot be read back
- **THEN** report local availability separately from unverified cloud ingestion
