## Purpose

Measure package use from committed source in the intended repositories, retaining original symbol identities through aliases and re-exports.

## ADDED Requirements

### Requirement: Scope consumer evidence to committed source

The verifier SHALL distinguish absent or mismatched clones from verified repositories and count named imports and re-exports by package and original symbol.

#### Scenario: Same basename across organizations

- **WHEN** a checkout belongs to a different organization
- **THEN** record the unmatched repository and exclude that checkout from its totals

#### Scenario: Nested source with aliases

- **WHEN** a nested source file contains comments, local aliases and type-only re-exports
- **THEN** count the original symbol and retain the exact module specifier, kind and source location without counting comments
