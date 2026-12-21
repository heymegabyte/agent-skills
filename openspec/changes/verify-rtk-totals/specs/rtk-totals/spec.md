## Purpose

Report measured RTK usage alongside missing observations and exclude inconsistent counts or invalid trace pairs.

## ADDED Requirements

### Requirement: Consistent RTK totals

Reports SHALL preserve measured step usage and exclude impossible command totals and invalid trace pairs.

#### Scenario: Partial measurement

- **WHEN** one of three distinct steps reports usage
- **THEN** fleet and journal totals retain that usage and the two missing steps

#### Scenario: Contradictory command counts

- **WHEN** a receipt claims more classified plus missing commands than observed events
- **THEN** the receipt contributes no classified or missing commands and cannot establish observed zero

#### Scenario: Journal constraints

- **WHEN** a journal row exceeds the byte bound or uses the reserved zero trace identifier
- **THEN** the oversized row fails the read and the invalid identifier cannot establish a paired trace
