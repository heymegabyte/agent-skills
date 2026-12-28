## Purpose

Enable offline package users to record requirements and interpret linkage checks accurately.

## ADDED Requirements

### Requirement: Standalone ledger procedure

The guide SHALL describe the packaged invocation, data location and exact distinction between recorded links, successful tests and closure conditions.

#### Scenario: Active requirement without links

- **WHEN** a must requirement is blocked and lacks both test and golden path
- **THEN** the guide predicts coverage exit 2 even though the record is absent from the literal open list

#### Scenario: Linked record without acceptance

- **WHEN** a requirement has only a test link and no acceptance criteria
- **THEN** the guide distinguishes passing coverage from refused normal closure and requires independent test evidence
