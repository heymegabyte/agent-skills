## Purpose

Keep SES setup and list suppression reproducible without exposing recipient data or contacting subscribers in tests.

## ADDED Requirements

### Requirement: Verify sender DNS

The reference SHALL stop when the dedicated SES DNS profile is missing, ambiguous or inconsistent with the declared identity.

#### Scenario: Incomplete delegation

- **WHEN** one of three Easy DKIM records is missing or mismatched
- **THEN** the check fails even when SPF and DMARC are present

### Requirement: Suppress one subscription

The example SHALL process a valid one-click request without login and preserve an opt-out across retries.

#### Scenario: Repeated opt-out

- **WHEN** an opaque link receives two valid form submissions
- **THEN** only the authorized subscriber and list are suppressed once
