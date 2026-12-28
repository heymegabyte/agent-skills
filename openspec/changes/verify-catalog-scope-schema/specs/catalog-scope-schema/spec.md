## Purpose

Translate catalog requests into complete, testable coverage while including account journeys only when requested.

## ADDED Requirements

### Requirement: Catalog scope consistency

The schema SHALL accept generated scopes with and without account journeys, require complete catalog coverage, and keep unrelated requests empty.

#### Scenario: Account journey requested

- **WHEN** a request includes catalog moderation
- **THEN** the account capability and requirement are present alongside core coverage and one pending selection

#### Scenario: Basic catalog requested

- **WHEN** the catalog has no account work
- **THEN** the schema rejects account capabilities or requirements and preserves all other required coverage

#### Scenario: Unrelated work

- **WHEN** a request targets a header color
- **THEN** its scope contains no catalog work and delivery compiles no catalog requirements

#### Scenario: Incomplete evidence

- **WHEN** a required quality is missing, capability coverage is duplicated or acceptance evidence is blank
- **THEN** the schema rejects the scope
