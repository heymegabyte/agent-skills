## Purpose

Evaluate field performance from comparable observations and enforce cumulative asset budgets for each route.

## ADDED Requirements

### Requirement: Separate field observations and route budgets

The guide SHALL classify the 75th percentile per metric in a single cohort with inclusive thresholds, require adequate evidence and reject invalid or over-budget asset inventories.

#### Scenario: Missing interaction data

- **WHEN** the cohort has fewer finalized interaction values than the declared minimum
- **THEN** the field check fails for insufficient data

#### Scenario: Cumulative JavaScript weight

- **WHEN** two individually small scripts exceed the total route budget
- **THEN** the route check rejects their cumulative weight
