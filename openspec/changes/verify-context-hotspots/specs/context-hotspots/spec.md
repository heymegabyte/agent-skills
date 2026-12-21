## Purpose

Help maintainers locate complex modules while distinguishing incomplete graph coverage from unavailable compiler measurements.

## ADDED Requirements

### Requirement: Scoped module metrics

The hotspot report SHALL require unambiguous metric columns, matching module scope, valid metrics and consistent counts before declaring complete coverage.

#### Scenario: Contradictory results

- **WHEN** the table declares fewer returned rows than supplied
- **THEN** the report retains valid candidates and marks coverage incomplete

### Requirement: Independent source evidence

The source measurement SHALL resolve the checkout compiler or an explicit compiler path independently of graph metrics.

#### Scenario: Optional compiler absent

- **WHEN** a checkout has no resolvable TypeScript compiler
- **THEN** the default measurement is unknown and graph metrics remain available
