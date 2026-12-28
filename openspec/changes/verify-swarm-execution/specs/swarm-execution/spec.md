## Purpose

Prevent invalid assignments and cancelled work from reaching dispatch, fallback or integration.

## ADDED Requirements

### Requirement: Valid execution inputs

The scheduler SHALL validate retry budgets, branch leases and worker classification before dispatch.

#### Scenario: Invalid execution graph

- **WHEN** an attempt count is outside positive safe integers, a branch lease has invalid syntax or a fallback gives OpenCode non-bounded work
- **THEN** validation rejects the graph before any adapter operation

### Requirement: Cancellation before dispatch

The scheduler SHALL check both cancellation interfaces before each new execution phase.

#### Scenario: Cancellation during a source read

- **WHEN** the caller cancels while the final source digest is being read
- **THEN** integration never starts and remaining work is cancelled

#### Scenario: Cancellation during preflight

- **WHEN** a throttled preflight returns after cancellation
- **THEN** the scheduler skips fallback and records cancellation
