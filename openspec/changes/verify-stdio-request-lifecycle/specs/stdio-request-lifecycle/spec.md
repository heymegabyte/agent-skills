## Purpose

Keep stdio sessions responsive to valid requests while isolating malformed notifications and cancelling only the work identified by the caller.

## ADDED Requirements

### Requirement: Correlated stdio request lifecycle

The dispatcher SHALL validate client metadata before dispatch, preserve readiness after malformed notifications and isolate cancellation by typed request ID.

#### Scenario: Malformed readiness signal

- **WHEN** an initialized notification carries an array as metadata
- **THEN** the session stays pending until a valid signal arrives

#### Scenario: Cancelled call

- **WHEN** a valid cancellation identifies a queued tool call
- **THEN** skip its handler and reply while preserving unrelated calls

#### Scenario: Late completion

- **WHEN** an already running handler completes after cancellation
- **THEN** suppress the result without claiming a side effect was reversed

#### Scenario: Invalid list cursor

- **WHEN** a client supplies a cursor to the unpaginated list
- **THEN** return invalid parameters without replaying the listing
