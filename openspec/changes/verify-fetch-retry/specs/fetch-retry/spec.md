## Purpose

Recover from transient request failures without replaying unsafe operations, overriding cancellation or allowing competing recovery probes.

## ADDED Requirements

### Requirement: Bounded repeatable requests

The utility SHALL preserve caller cancellation, honor valid Retry-After limits, release discarded bodies and restrict automatic retries to replayable requests.

#### Scenario: Request cannot be repeated

- **WHEN** the request carries a stream or uses a non-idempotent method without a key or supported opt-in
- **THEN** return its first response or report its single failed attempt

#### Scenario: Retry delay exceeds the cap

- **WHEN** the server requests a longer wait than the configured cap
- **THEN** return the response with its body available and send no retry

#### Scenario: Caller stops an operation

- **WHEN** either signal aborts during an attempt or backoff
- **THEN** preserve the reason and suppress further attempts

### Requirement: Controlled circuit recovery

A named circuit SHALL admit a single recovery probe and ignore stale outcomes from earlier circuit generations.

#### Scenario: Concurrent probes

- **WHEN** a recovery request is pending
- **THEN** another request fails immediately without reaching the upstream

#### Scenario: Reset during a pending request

- **WHEN** a failed request finishes after manual reset
- **THEN** keep the newly reset circuit closed
