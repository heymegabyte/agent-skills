## Purpose

Preserve historical review inputs independently from the integrated revision.

## ADDED Requirements

### Requirement: Reconstruct exact review inputs

The verifier SHALL compare recovered bytes with original claims and keep candidate and main observations separate.

#### Scenario: Presentation differences

- **WHEN** schema and remediation bytes reproduce the original digests
- **THEN** compare parsed values with the candidate and reviewed main

#### Scenario: Different task decisions

- **WHEN** the recovered ledger differs from the candidate
- **THEN** verify the changed receipts and the two distinct task decisions without promoting the blocked review

#### Scenario: Altered reconstruction

- **WHEN** recovered bytes change even without a semantic change
- **THEN** reject the changed digest
