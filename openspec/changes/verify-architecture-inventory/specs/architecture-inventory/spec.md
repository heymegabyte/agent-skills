## Purpose

Distinguish verified historical records from live provider and release evidence while preserving unresolved architecture findings.

## ADDED Requirements

### Requirement: Historical review boundaries

The suite SHALL distinguish inventory integrity, controlled wrapper results, provider execution and release evidence.

#### Scenario: Ambiguous capability

- **WHEN** six profiles report wrapper success with one partial installation
- **THEN** count the partial profile separately and reject unsupported authentication or live execution claims

#### Scenario: Conflicting architecture evidence

- **WHEN** the pending rereview timestamp follows the nominal final review
- **THEN** surface the conflict and preserve the original pending verdict and unobserved release boundaries

#### Scenario: Changed requirement identity

- **WHEN** a requirement or pending task is substituted without changing totals
- **THEN** reject the altered mapping even if the payload checksum is recomputed

#### Scenario: Missing repository history

- **WHEN** historical Git objects are unavailable
- **THEN** report a skipped historical comparison while still verifying local archived records
