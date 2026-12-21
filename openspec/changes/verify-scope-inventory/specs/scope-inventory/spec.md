## Purpose

Reconcile historical scope totals with the underlying package inventories and flag ambiguous repository identities without rewriting the original claims.

## ADDED Requirements

### Requirement: Verify historical inventory calculations

The verifier SHALL reject duplicate keys, ambiguous consumer joins and inconsistent aggregate inputs and return corrected counts separately from historical assertions.

#### Scenario: Two organizations share a basename

- **WHEN** a usage entry could match both repositories
- **THEN** the verifier refuses the join

#### Scenario: Summary drift

- **WHEN** recorded symbol counts disagree with the package arrays
- **THEN** the report identifies the mismatches and retains separate declared and observed totals
