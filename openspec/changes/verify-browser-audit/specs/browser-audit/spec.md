## Purpose

Keep browser audits reproducible by checking the actual response, document and accessibility findings together.

## ADDED Requirements

### Requirement: Collect reproducible browser evidence

The guide SHALL collect scoped browser errors, require the expected document and evaluate a locally installed accessibility checker.

#### Scenario: An HTTP error renders a heading

- **WHEN** the response has an error status
- **THEN** the audit rejects it
