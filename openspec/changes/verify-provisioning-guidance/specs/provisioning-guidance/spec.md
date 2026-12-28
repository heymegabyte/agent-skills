## Purpose

Preserve live configuration when provider state is uncertain and keep administrative credentials out of application runtimes and reports.

## ADDED Requirements

### Requirement: Preserve live values and isolate credentials

Both provisioning guides SHALL distinguish confirmed absence from uncertainty, keep privileged identities outside application runtimes and avoid disclosing secret material in evidence.

#### Scenario: Unavailable metadata

- **WHEN** a local lookup is empty or the provider cannot verify the destination
- **THEN** preserve existing state and record the unresolved dependency

#### Scenario: Review

- **WHEN** reviewers inspect the two guides
- **THEN** each fits the instruction budget and points to the host policy and recovery controls
