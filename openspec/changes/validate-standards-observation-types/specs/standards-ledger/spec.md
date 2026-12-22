## Purpose

Reconcile standards adoption across historical inventories and worksheets without confusing observed repositories, declared consumers and verified runtime coverage.

## ADDED Requirements

### Requirement: Typed source observations

The verifier SHALL reject malformed flags, impossible counts and out-of-range decimal percentages before relying on aggregate evidence.

#### Scenario: Offsetting invalid values

- WHEN a negative count is balanced by an increase elsewhere
- THEN reconciliation fails even with unchanged totals

#### Scenario: Invalid baseline metadata

- WHEN a worksheet percentage exceeds 100 or the configuration flag is unknown
- THEN the baseline fails validation

#### Scenario: Current historical inputs

- WHEN the committed evidence is reconciled
- THEN both reports retain their historical totals and the five worksheet citations resolve
