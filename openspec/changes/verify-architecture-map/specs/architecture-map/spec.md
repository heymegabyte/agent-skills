## Purpose

Give maintainers a reproducible map of agents, packs and integrations drawn solely from the checkout.

## ADDED Requirements

### Requirement: Reproducible checkout map

The generator SHALL derive the map from repository catalogs without reading user hooks or emitting a generation date.

#### Scenario: Check the current map

- **WHEN** a maintainer runs the generator with `--check` from another directory
- **THEN** it returns success for the exact expected map, fails for stale or missing output and leaves the checkout untouched

#### Scenario: Inspect indexed contents

- **WHEN** the maintainer generates the map
- **THEN** it distinguishes agent aliases, renders complete pack descriptions and reports declared plugin hooks and MCP entries

#### Scenario: Malformed input

- **WHEN** metadata is invalid or the server inventory is inconsistent
- **THEN** generation fails without replacing the last good map
