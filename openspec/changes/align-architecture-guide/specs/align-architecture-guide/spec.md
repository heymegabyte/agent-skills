## Purpose

Help maintainers locate each plugin component and distinguish checkout inventory from configured and available capabilities.

## ADDED Requirements

### Requirement: Generate source-backed architecture guidance

The architecture map SHALL distinguish plugin declarations, hook configuration and registry inventory.

#### Scenario: Valid catalog

- **WHEN** the guide is regenerated
- **THEN** it preserves source links and includes style declarations, configured hook timeouts and canonical MCP variants

#### Scenario: Inconsistent catalog

- **WHEN** a declared style is absent or registry totals or replacement relationships disagree
- **THEN** generation fails before changing the existing guide
