## Purpose

Detect rule growth at exact thresholds and distinguish genuine violations from unavailable baseline comparisons.

## ADDED Requirements

### Requirement: Accurate rule growth

The checker SHALL compare physical lines without rounding and return a distinct nonzero CI status when it cannot perform the comparison.

#### Scenario: Close threshold

- **WHEN** a rule grows from 1004 to 1205 lines without an exception
- **THEN** CI reports a violation even though one decimal place hides the excess

#### Scenario: Missing baseline

- **WHEN** Git cannot resolve HEAD
- **THEN** the JSON summary describes the incomplete check and CI exits with status 2
