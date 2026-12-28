## Purpose

Distinguish broken evaluation fixtures from incorrect or unstable skill selections before accepting offline routing evidence.

## ADDED Requirements

### Requirement: Meaningful offline routing evidence

The evaluator SHALL validate the full versioned suite against known router IDs before running a case. It SHALL reject empty or ambiguous assertions and report setup errors separately from mismatches.

#### Scenario: Unknown forbidden ID

- **WHEN** the last case references a missing forbidden target
- **THEN** no prompt runs and the CLI emits a JSON failure with status code 2

#### Scenario: Negative control

- **WHEN** a valid forbidden-only case selects a known target for a non-trigger reason
- **THEN** the case passes if both selections agree and routing has no dependency failures

#### Scenario: Unstable selection

- **WHEN** repeated selections differ
- **THEN** the report identifies the unstable case and the CLI exits with status code 1
