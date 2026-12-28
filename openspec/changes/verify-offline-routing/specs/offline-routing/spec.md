## Purpose

Limit offline navigation to approved pages and preserve genuine server errors so visitors can distinguish missing content from lost connectivity.

## ADDED Requirements

### Requirement: Limit offline behavior to approved pages

The worker SHALL precache only the revisioned offline document and preserve HTTP errors. The validator SHALL require a working root link and reject automatic refresh.

#### Scenario: HTTP error

- **WHEN** an approved navigation returns 404
- **THEN** the original server response remains visible
