## Purpose

Preserve the full blog requirements catalog and distinguish verified implementation from plans whose supporting tests are unavailable.

## ADDED Requirements

### Requirement: Keep goals separate from verified delivery

The blog catalog SHALL preserve all A01 through L30 requirements and withhold unsupported implementation claims.

#### Scenario: Referenced test is absent

- **WHEN** the upstream tree lacks the referenced test
- **THEN** the affected requirement remains visible with unverified status and no active test claim
