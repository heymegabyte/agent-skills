## Purpose

Distinguish a reachable release from healthy dependencies and retain scheduled failure observations when the application cannot respond.

## ADDED Requirements

### Requirement: Detect false health reports

The guide SHALL distinguish shallow release identity from bounded dependency checks, reject stale or invalid observations and preserve scheduled failures.

#### Scenario: Missing object

- **WHEN** R2 returns null or throws
- **THEN** the deep response returns HTTP 503 and reports an R2 error

#### Scenario: Monitor cannot reach the application

- **WHEN** the request fails
- **THEN** the monitor queues a failed observation with its scheduled time and propagates delivery failures
