## Purpose

Confirm that each read-only provider handler sends the expected request once and preserves simulated service errors.

## ADDED Requirements

### Requirement: Read-only provider evaluations

Each variant SHALL expose three executable fixture suites with distinct case IDs and exact expected GET requests.

#### Scenario: Request construction

- **WHEN** the recorder receives synthetic list, search or pagination input
- **THEN** each named handler issues exactly one request matching the fixture URL and method

#### Scenario: Error preservation

- **WHEN** the recorder returns a client error or throttled response
- **THEN** the handler returns the original JSON error body and marks the result as a tool error
