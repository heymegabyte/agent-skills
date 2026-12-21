## Purpose

Separate package migrations from application migrations and verify the shared D1 schema before enabling stateful operations.

## ADDED Requirements

### Requirement: Shared D1 release evidence

Deployment guidance SHALL distinguish package-owned migration history from consumer migration history, require a rehearse-and-retry check where both use the same database, and establish current schema before activation.

#### Scenario: A package has stateful and stateless consumers

- **WHEN** a consumer uses only a stateless package operation
- **THEN** its package dependency alone does not admit shared database changes
