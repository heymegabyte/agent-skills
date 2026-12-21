## Purpose

Bind receipts to their requested run and preserve valid counters through import.

## ADDED Requirements

### Requirement: Bind receipts to their requested run and preserve valid counters through import.

The implementation SHALL bind receipts to their requested run and preserve valid counters through import.

#### Scenario: a verified Bash log has no usage or a positive graph duration rounds to zero

- **WHEN** a verified Bash log has no usage or a positive graph duration rounds to zero
- **THEN** the importer accepts the run without fabricating token counts or accepting ambiguous identities
