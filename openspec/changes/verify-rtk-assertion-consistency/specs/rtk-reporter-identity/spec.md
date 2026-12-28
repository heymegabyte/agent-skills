## Purpose

Prove that wrapped results belong to the intended disposable tests.

## ADDED Requirements

### Requirement: Consistent reporter evidence

Qualification SHALL reject contradictions between fixture identity, suite totals and individual outcomes.

#### Scenario: Incorrect assertion

- **WHEN** a failure contains the two expected strings in reversed roles
- **THEN** the verifier refuses to credit the intentional assertion

#### Scenario: Hidden error

- **WHEN** a passing result includes an error or a failing suite is reported as passed
- **THEN** qualification fails even if test totals match
