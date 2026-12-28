## Purpose

Reconcile standards adoption across historical inventories and worksheets without confusing observed repositories, declared consumers and verified runtime coverage.

## ADDED Requirements

### Requirement: Offline ledger reconciliation

The checker SHALL validate the corrected ledger against both historical JSON inventories and all five worksheets using distinct populations.

#### Scenario: Source-only repository

- **WHEN** an observed repository lacks a declaration
- **THEN** count it outside the declared cohort and retain the historical count

#### Scenario: Corrupt baseline

- **WHEN** origins disagree, tabular evidence is malformed or the corrected totals differ
- **THEN** fail the catalog check

#### Scenario: Review scope

- **WHEN** the offline check passes
- **THEN** preserve unknown runtime coverage and unresolved export gaps
