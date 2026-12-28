## Purpose

Preserve release standards while distinguishing project targets from measured behavior.

## ADDED Requirements

### Requirement: Apply reproducible verification gates

Verification guidance SHALL retain the canonical viewport matrix, isolate production tests and separate automated checks from human or independent review.

#### Scenario: Browser review

- **WHEN** a browser operator tests a release
- **THEN** the six required widths are checked independently of supplemental viewport coverage

#### Scenario: Test failure

- **WHEN** a new test must fail before implementation
- **THEN** the failure is demonstrated in isolation without deploying a broken candidate or changing real customer data

#### Scenario: Public verification

- **WHEN** a route passes automated checks
- **THEN** accessibility, search eligibility and release evidence remain separate claims requiring their own observations
