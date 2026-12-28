## Purpose

Keep rename evidence verifiable from the initial tool handshake through the returned summary.

## ADDED Requirements

### Requirement: Negotiate tool access

The client SHALL require the configured protocol version and a tools capability object before sending requests.

#### Scenario: Unsupported worker

- **WHEN** a worker advertises an incompatible version or omits the tools capability
- **THEN** no tool call is sent

### Requirement: Preserve final evidence

The adapter SHALL validate the final invariant document and publish a bounded summary that retains the observed totals.

#### Scenario: Invalid invariant

- **WHEN** a declaration repeats a JSON key or the resulting document would exceed 256 KiB
- **THEN** the original document remains unchanged

#### Scenario: Late summary

- **WHEN** the retrieved totals appear beyond the excerpt budget
- **THEN** the published excerpt still includes those totals within the budget
