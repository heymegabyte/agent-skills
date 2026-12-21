## Purpose

Evaluate cost targets before rounding and preserve reproducible estimates when new workload inputs are invalid.

## ADDED Requirements

### Requirement: Precise goal evaluation

The estimator SHALL compare the unrounded savings against the requested target.

#### Scenario: Rounded near miss

- **WHEN** an estimate falls short but rounds to the requested percentage
- **THEN** JSON, Markdown and the exit code agree on a miss

### Requirement: Validate estimate inputs

The CLI SHALL reject invalid or ambiguous estimates before publishing a report.

#### Scenario: Malformed workload

- **WHEN** a count is fractional, negative, boolean or missing
- **THEN** exit with code 2 and leave the previous output intact

#### Scenario: Historical rates

- **WHEN** the documented sensitivity scenarios are reproduced offline
- **THEN** their rounded values remain reproducible and the report explains its assumptions
