## Purpose

Exercise every registered provider case against simulated services to verify request construction, input limits and error handling.

## ADDED Requirements

### Requirement: Complete provider evaluation discovery

The runner SHALL exercise every declared case on every reviewed base and hardened server with an intercepted transport.

#### Scenario: A suite is missing or repeated

- **WHEN** the registered count disagrees with disk, a suite has the wrong owner or a case ID repeats across files
- **THEN** verification fails before a provider result is accepted

### Requirement: Verify outcomes independently

The runner SHALL check exact request construction and returned tool error semantics using synthetic responses.

#### Scenario: A provider rejects a request

- **WHEN** a simulated provider returns a non-success response
- **THEN** the tool must mark the response as an error and preserve the expected diagnostic

#### Scenario: Oversized arguments

- **WHEN** an evaluation exceeds the local argument boundary
- **THEN** the handler rejects it before issuing any request
