## ADDED Requirements

### Requirement: Paperclip counter reconciliation

Paperclip OpenCode export SHALL associate corrections with the original run.

#### Scenario: An earlier observation has an attached correction

- **WHEN** an earlier observation has an attached correction
- **THEN** reconcile the effective counters without counting a second execution
