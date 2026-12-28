## Purpose

Honor an isolated graph attempt’s time budget and ensure the recorded worker outcome agrees with the host response.

## ADDED Requirements

### Requirement: Attempt deadline

The harness SHALL apply the caller timeout during admission, startup and launch and forward host or caller cancellation to the worker.

#### Scenario: Slow validator

- **WHEN** the validator takes longer than the attempt budget
- **THEN** the request fails before consuming the admission or launching the worker

### Requirement: Report validated outcomes

The harness SHALL reject a cancelled or malformed success before returning a successful outcome to admission. It SHALL retain numeric worker failures and avoid exposing private launcher errors.

#### Scenario: Empty successful reply

- **WHEN** a worker reports exit zero with blank text
- **THEN** the attempt fails and the terminal receipt carries no successful exit code

#### Scenario: Worker failure

- **WHEN** a worker exits with a nonzero code
- **THEN** the receipt and host error retain that code
