## Purpose

Summarize severity and confidence across audit reports while isolating failed checks and inconsistent totals.

## ADDED Requirements

### Requirement: Faithful aggregation

The dashboard SHALL count the twelve supported reports and preserve explicit confidence ratings.

#### Scenario: Mixed severity

- **WHEN** a report contains HIGH, MEDIUM or LOW findings
- **THEN** the dashboard includes their counts in the appropriate columns

#### Scenario: Token ceilings

- **WHEN** either token ceiling is exceeded
- **THEN** each exceeded ceiling contributes one HIGH finding

### Requirement: Isolated execution

The dashboard SHALL isolate invalid or failed children and clean up temporary output.

#### Scenario: Child reports JSON and fails

- **WHEN** a child fails even with parseable output or returns inconsistent totals
- **THEN** its row is skipped, other rows remain available and the advisory dashboard exits successfully
