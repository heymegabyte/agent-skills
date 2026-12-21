## Purpose

Ensure every supported harness passes an unambiguous request to the intended host and receives a matching preparation receipt.

## ADDED Requirements

### Requirement: Trustworthy explicit hydration receipts

The wrapper SHALL accept only unambiguous harness and host options and verify the returned stage and request before reporting hydration or dispatching governed work.

#### Scenario: Duplicate option

- **WHEN** a caller repeats a harness or host option
- **THEN** the wrapper reports usage failure before invoking the hydrator

#### Scenario: Malformed request

- **WHEN** a caller supplies a non-object or an invalid checkout field
- **THEN** the wrapper rejects the request without emitting a receipt

#### Scenario: Unrelated response

- **WHEN** the child returns a different original prompt or incomplete hydration fields
- **THEN** the wrapper refuses both normal output and host handoff

#### Scenario: Declared routes

- **WHEN** the eight supported harnesses are enumerated
- **THEN** their commands, hook declarations and handoff flags agree with the wrapper
