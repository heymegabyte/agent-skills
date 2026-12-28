## Purpose

Keep the template utility entry point complete and preserve the source and type of every public binding.

## ADDED Requirements

### Requirement: Complete utility entry point

The template SHALL expose every directly declared public type and runtime binding through explicit named re-exports with the documented context aliases.

#### Scenario: Missing or mistyped binding

- **WHEN** a required export disappears, changes source or loses its type marker
- **THEN** validation reports an error without executing template code

#### Scenario: Actual entry point

- **WHEN** a consumer imports the complete entry point
- **THEN** every runtime binding including createProviderRegistry resolves to its original implementation
