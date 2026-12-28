## Purpose

Ensure each emitted Codex graph receipt is bound to private host evidence and can be ingested without exposing raw logs.

## ADDED Requirements

### Requirement: Validate host evidence

The reader SHALL require a single private consumed marker, exact host binding records and a valid derived span identity.

#### Scenario: Conflicting evidence

- **WHEN** a marker is shared or a graph or terminal record contains a conflicting field
- **THEN** direct projection fails without exposing record content

#### Scenario: Default model

- **WHEN** the admission omits its model and all binding and computation evidence identifies Codex
- **THEN** the reader uses the host's Codex default

### Requirement: Bound batch delivery

The reader SHALL emit only unique trace identities within the collector's input limits.

#### Scenario: Oversized or duplicate batch

- **WHEN** valid runs together exceed the byte budget or repeat a trace ID
- **THEN** the CLI fails without emitting partial receipt data

#### Scenario: Invalid selection

- **WHEN** the run ID is empty
- **THEN** the reader rejects the selection without entering discovery
