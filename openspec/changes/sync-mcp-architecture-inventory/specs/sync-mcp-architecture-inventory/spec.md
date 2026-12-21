## Purpose

Keep checkout architecture counts synchronized with the same static discovery snapshot used to generate the MCP inventory.

## ADDED Requirements

### Requirement: Consistent checkout catalog

The checkout generator SHALL validate and stage the architecture map alongside generated guides before publishing the registry.

#### Scenario: Counts change

- **WHEN** checkout catalog generation discovers an updated tool count
- **THEN** the map and registry use the same new count in one invocation

#### Scenario: Map alone has drifted

- **WHEN** the read-only catalog check sees a stale table
- **THEN** it fails and leaves every output unchanged

#### Scenario: Unrelated edits

- **WHEN** the map contains unrelated changes before the server section
- **THEN** generation stops before replacing the registry or guides
