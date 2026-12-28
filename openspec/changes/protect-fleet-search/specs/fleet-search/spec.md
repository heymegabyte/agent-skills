## Purpose

Rebuild fleet search indexes without losing prior results, following redirected paths or disclosing credentials in reports.

## ADDED Requirements

### Requirement: Keep fleet state local and recoverable

Fleet operations SHALL publish complete derived state and preserve unrelated files.

#### Scenario: Rebuilding search

- **WHEN** an input cannot be read during a refresh
- **THEN** retain the prior index and withhold the success count

#### Scenario: Linked input or destination

- **WHEN** a linked path points beyond a selected source or aliases a database
- **THEN** exclude the input or reject the destination without modifying its target

#### Scenario: Escaped credential

- **WHEN** a structured report contains an environment credential with quoted characters
- **THEN** redact the value before serialization and preserve valid JSON
