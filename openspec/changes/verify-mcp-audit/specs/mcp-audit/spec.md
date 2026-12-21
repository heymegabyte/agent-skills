## Purpose

Audit local MCP implementations, evaluation suites and handler checks without running server code or losing diagnostic output.

## ADDED Requirements

### Requirement: Repository inventory

The audit SHALL compare local server folders with the generated implementation inventory independently of home configuration.

#### Scenario: Inventory disagreement

- **WHEN** inventory entries are duplicated, malformed or out of date
- **THEN** the audit reports the mismatch and preserves structured output

### Requirement: Accurate evidence

The audit SHALL distinguish valid suites from malformed fixtures and scan TypeScript without executing server code.

#### Scenario: Invalid eval file

- **WHEN** a suite has no tests or reuses an identifier
- **THEN** it cannot satisfy the three-file target and the diagnostic is visible in CI

#### Scenario: Independent handlers

- **WHEN** one handler checks its response and another returns unchecked content
- **THEN** only the latter attracts an advisory for that return

### Requirement: Complete reporting

The CLI SHALL preserve complete JSON even when CI exits unsuccessfully.

#### Scenario: Large inventory

- **WHEN** high-confidence findings accompany a report larger than a pipe buffer
- **THEN** the recipient can parse the entire report and reconcile the totals
