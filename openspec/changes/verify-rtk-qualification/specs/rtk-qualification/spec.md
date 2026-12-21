## Purpose

Confirm that filtered ESLint and TypeScript output preserves the expected diagnostics and leaves the fixture unchanged.

## ADDED Requirements

### Requirement: Verify optional diagnostic fixtures

The isolated CLI report SHALL qualify ESLint and TypeScript only when the original fixture diagnostics and presentation contract hold.

#### Scenario: Invalid lint report

- **WHEN** JSON is malformed, describes another file or disagrees with the single expected warning
- **THEN** the JSON scenario fails and the report preserves other scenario results

#### Scenario: Invalid typecheck evidence

- **WHEN** a typecheck emits JavaScript, displays a degraded result or reports an unrelated error
- **THEN** the affected run fails even if its exit code matches
