## Purpose

Detect substitutions in archived evaluations while retaining the original review verdict and limits on what the evidence proves.

## ADDED Requirements

### Requirement: Verify the scope of task 10.3 evidence

The repository SHALL reconcile the archived evaluation with its review and linked records while preserving the original claim limits.

#### Scenario: Count-preserving substitution

- **WHEN** a scenario, classification or receipt is replaced while the schema still accepts the document
- **THEN** the semantic check rejects the substitution

#### Scenario: Historical source changes

- **WHEN** a later release record supersedes the original blocker
- **THEN** the check uses the digest from the historical review and retains the blocked outcome

#### Scenario: Review provenance

- **WHEN** a reviewer verdict, evidence strength or timestamp contradicts the evaluation
- **THEN** the check rejects the review

#### Scenario: Unmatched schema bytes

- **WHEN** the relocation record and the archived schema have different digests
- **THEN** the test reports the discrepancy without claiming a verified schema transfer
