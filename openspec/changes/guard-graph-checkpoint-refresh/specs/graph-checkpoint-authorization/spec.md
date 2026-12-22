## Purpose

Prevent invalid graph checkpoint requests from initiating further index work or publishing stale observations.

## ADDED Requirements

### Requirement: Check authority before each graph call

Graph checkpoint preparation SHALL validate the original request and current durable authority before each graph call and retain the earlier context or lease expiry.

#### Scenario: Expired or malformed request

- **WHEN** checkpoint metadata is invalid or its deadline has passed
- **THEN** preparation invokes no graph tool and writes no checkpoint

#### Scenario: Revocation during coverage lookup

- **WHEN** the writer releases the lease while baseline coverage is being checked
- **THEN** no index refresh or checkpoint publication follows

#### Scenario: Mutated request during observation

- **WHEN** the caller changes request metadata during a graph callback
- **THEN** preparation uses the original task, context and state destination

#### Scenario: Expiry during refresh

- **WHEN** an external update returns after the deadline
- **THEN** no subsequent graph query or checkpoint publication occurs
