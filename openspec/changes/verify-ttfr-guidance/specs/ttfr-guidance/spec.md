## Purpose

Measure page paint at every supported width and preserve measurement errors separately from budget failures and field observations.

## ADDED Requirements

### Requirement: Reproducible paint measurements

The performance rule SHALL run the repository validator at all six supported widths, propagate errors and distinguish field and laboratory evidence.

#### Scenario: One width exceeds budget

- **WHEN** one invocation returns a budget failure
- **THEN** every width is exercised and the combined command fails

#### Scenario: Run cannot be measured

- **WHEN** an audit fails with an input or measurement error
- **THEN** the combined status preserves that error even if a later paint budget fails
