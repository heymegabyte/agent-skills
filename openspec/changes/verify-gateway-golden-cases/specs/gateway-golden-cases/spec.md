## Purpose

Test gateway ranking, tool results and section retrieval costs against meaningful examples over the local protocol.

## ADDED Requirements

### Requirement: Verify gateway outcomes

The evaluator SHALL reject invalid suites and verify meaningful tool results, ranked paths and relative load costs over local stdio.

#### Scenario: Misleading output

- **WHEN** a result is blank, unexpectedly signals an error or mentions the expected path outside the ranked hits
- **THEN** the case fails

#### Scenario: Section budget

- **WHEN** a section is as long as the full document or the comparison fails
- **THEN** the case fails

#### Scenario: Invalid suite

- **WHEN** IDs collide or a scoring mode is unknown
- **THEN** the harness rejects the suite before launching a client
