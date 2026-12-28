## ADDED Requirements

### Requirement: Trustworthy lint advisory metadata

The aggregator SHALL reject malformed local metadata and reconcile counters before treating a skipped advisory as valid.

#### Scenario: Skip with findings

- **WHEN** a Semgrep report has no rows but declares a skip and a positive drift count
- **THEN** it contributes to advisory failure without incrementing the skip count

#### Scenario: Invalid source identity

- **WHEN** a child reports a relative repository path, impossible UTC date or invalid Git identifier
- **THEN** the aggregator marks the advisory failed and excludes its payload
