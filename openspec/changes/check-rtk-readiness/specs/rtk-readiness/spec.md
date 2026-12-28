## Purpose

Require complete, correctly typed test results before treating filtered Playwright and Jest reports as equivalent to their originals.

## ADDED Requirements

### Requirement: Reporter evidence

The optional CLI probes SHALL reject malformed or incomplete fixture totals and return failed checks for invalid JSON reports.

#### Scenario: Missing Playwright evidence

- **WHEN** the JSON reporter omits the expected count or reports skipped tests
- **THEN** the exact JSON check and overall Playwright case fail

#### Scenario: Mistyped Jest values

- **WHEN** either reporter supplies a numeric success value or a boolean result count
- **THEN** JSON parity fails even when both outputs are identical
