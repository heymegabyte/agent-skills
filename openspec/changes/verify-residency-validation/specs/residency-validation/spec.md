## Purpose

Compare local D1 and R2 residency declarations with project policy for each environment. Preview narrowly scoped repairs and keep deployment status separate.

## ADDED Requirements

### Requirement: Check complete local residency declarations

The validator SHALL check root and named environment bindings and distinguish local evidence from deployed state.

#### Scenario: Invalid configuration

- **WHEN** parsing or input validation fails
- **THEN** exit 2 without changing the file

#### Scenario: Incomplete or conflicting evidence

- **WHEN** D1 lacks matching inventory or an R2 declaration differs from project policy
- **THEN** identify the affected binding and environment and exit 1

#### Scenario: Reviewed repair

- **WHEN** an eligible R2 TOML declaration is missing
- **THEN** preview or confirm only that insertion, verify its semantic effect, and report unresolved findings
