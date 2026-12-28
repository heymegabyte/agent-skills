## Purpose

Prove that wrapped results belong to the intended disposable tests.

## ADDED Requirements

### Requirement: Reporter identity

The verifier SHALL check both totals and exact fixture outcomes before accepting reporter results.

#### Scenario: A substituted failure

- **WHEN** a report has the expected counts but omits the intentional failing assertion
- **THEN** the report fails verification

#### Scenario: Independent Jest workspace

- **WHEN** Jest and pnpm are supplied without TypeScript
- **THEN** both package script and exec probes run for passing and failing tests
