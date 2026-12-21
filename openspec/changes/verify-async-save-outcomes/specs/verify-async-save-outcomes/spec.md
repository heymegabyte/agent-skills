## Purpose

Ensure a user can distinguish submitted work from a confirmed save and retry safely when a response is lost.

## ADDED Requirements

### Requirement: Honest operation outcomes

The examples SHALL require durable acceptance, bind a key to one scoped intent and distinguish uncertain outcomes from explicit rejection.

#### Scenario: Client repeats a request

- **WHEN** the same actor retries the same key after losing a response
- **THEN** the same payload resolves to existing work and changed input conflicts

#### Scenario: Background processing fails

- **WHEN** a write fails before the completion transaction commits
- **THEN** work remains recoverable and the UI cannot indicate completion

### Requirement: Failure boundaries

Required authorization SHALL fail closed while eligible optional data may degrade within explicit limits.

#### Scenario: Identity service fails

- **WHEN** the authorization service is unavailable
- **THEN** no protected work runs and the caller receives an availability error
