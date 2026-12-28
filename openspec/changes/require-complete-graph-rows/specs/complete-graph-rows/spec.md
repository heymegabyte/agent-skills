## Purpose

Prevent ambiguous graph evidence from driving code impact, dependency ordering and test selection.

## ADDED Requirements

### Requirement: Verify complete grouped graph results

Graph consumers SHALL validate grouped results before selecting definitions, dependencies or direct tests.

#### Scenario: Ambiguous definition

- **WHEN** a search contains duplicate columns, invalid groups or contradictory completion metadata
- **THEN** do not confirm the code definition or use the result for a change order

#### Scenario: Invalid dependency table

- **WHEN** the trace claims zero callees but the table is absent or malformed
- **THEN** withhold the order while accepting a verified empty table

#### Scenario: Uncertain direct test selection

- **WHEN** caller metadata or its file lookup is ambiguous
- **THEN** select the broader suite without reporting partial direct coverage
