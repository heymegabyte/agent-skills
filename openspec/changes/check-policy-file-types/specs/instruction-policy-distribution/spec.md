## Purpose

Keep local policy verification responsive when a configured path does not resolve to a regular file.

## ADDED Requirements

### Requirement: Inspect resolved instruction inputs

The audit SHALL report a dangling or nonregular installed link as drift and continue evaluating other homes without consuming the special file.

#### Scenario: A linked instruction path targets a named pipe

- **WHEN** a home points to a pipe with no writer
- **THEN** the audit finishes with drift and reports the remaining homes

#### Scenario: An installed regular file is linked

- **WHEN** the target contains the canonical managed block
- **THEN** audit succeeds and repair never replaces the link
