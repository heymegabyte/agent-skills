## Purpose

Give maintainers consistent skill health evidence when reviewing the complete checkout or an individual pack.

## ADDED Requirements

### Requirement: Consistent selection

The reports SHALL use exact declared membership, reject invalid filters and include named extensions in full skill scans.

#### Scenario: Cross-listed skill

- **WHEN** a pack includes a skill whose primary claim names another pack
- **THEN** both skill reports include it and the graph shows only members of the selected pack

#### Scenario: No skills

- **WHEN** a valid pack contains only rules or helpers
- **THEN** both skill reports show zero skills and the graph retains all declared members

### Requirement: Honest totals and edges

The budget report SHALL count each skill once in the overall total and the graph SHALL represent each shared pair once without direction.

#### Scenario: Missing declarations

- **WHEN** a marker appears only in a fenced example
- **THEN** the skill is reported as unstamped and receives no budget points

#### Scenario: Overlapping packs

- **WHEN** two skills share several packs
- **THEN** their graph contains one edge and their budgets contribute once each to the overall total
