## Purpose

Ensure the disposable Codex probe only reports success for verified tool behavior.

## ADDED Requirements

### Requirement: Verify observed tool behavior

The canary SHALL enforce exact inventory, successful marker retrieval and an explicit execution denial even under optimized Python.

#### Scenario: Optimized run

- **WHEN** a tool fails, a marker is absent or the denial is unrelated
- **THEN** the probe fails without emitting raw tool output

#### Scenario: Valid offline run

- **WHEN** the expected tools and marker are observed and execution is disabled
- **THEN** the probe reports success

### Requirement: Bound response handling

The canary SHALL use bounded frames and a single response deadline per request.

#### Scenario: Partial or noisy transport

- **WHEN** a frame stalls, exceeds its byte limit or notifications outlast the deadline
- **THEN** the probe fails and reaps the child process
