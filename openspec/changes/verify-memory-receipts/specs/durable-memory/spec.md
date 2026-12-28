## Purpose

Protect durable memory from repeated writes, obsolete approvals and unsafe journal updates when recovering from partial failures.

## ADDED Requirements

### Requirement: Preserve write identity

The CLI SHALL require a confirmed write with a unique document identity and honor only current claim approvals.

#### Scenario: Postprocessing failure

- **WHEN** a completed write reports a later failure
- **THEN** its receipt remains pending and retry does not dispatch a second write

#### Scenario: Repeated value

- **WHEN** a claim returns to a former value after replacement
- **THEN** the original approval cannot authorize a further replacement

### Requirement: Preserve fallback integrity

The publisher SHALL append only to private regular journals at a valid line boundary.

#### Scenario: Unsafe journal

- **WHEN** the journal is hard-linked or ends in a partial line
- **THEN** the command leaves its bytes unchanged and publishes no banner
