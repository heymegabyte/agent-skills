## Purpose

Check authorization, artifact integrity and revision identity at each planning boundary while protecting staged work and recovery history.

## ADDED Requirements

### Requirement: Verify each planning boundary

The offline suite SHALL detect unauthorized sessions, altered artifact batches and source evidence that disagrees with the execution receipt.

#### Scenario: Invalid plan

- **WHEN** a session lacks approval or a proposed change lacks required structure
- **THEN** the planner rejects the response before materialization

#### Scenario: Invalid batch

- **WHEN** a path occurs twice or the host index already contains changes
- **THEN** the materializer rejects the batch without advancing the branch or discarding staged content

#### Scenario: Unbound evidence

- **WHEN** a worker or delivery revision disagrees with the accepted source
- **THEN** the corresponding integration or evidence read rejects it

#### Scenario: Valid independent work

- **WHEN** two independent workers integrate successfully
- **THEN** the resulting commit retains both accepted files and the recovery reference retains a later conflicting revision
