## Purpose

Keep operational guidance accurate when monitoring, rollout decisions and build events travel through distributed services.

## ADDED Requirements

### Requirement: Operational evidence

Runtime guidance SHALL distinguish delivery evidence, consent, plan constraints and action authority.

#### Scenario: A monitor receives an access challenge

- **WHEN** an edge responds without exercising the expected application
- **THEN** distinguish edge reachability from application health and report which signal was observed

#### Scenario: A rollout is stopped

- **WHEN** stale configuration or an override could otherwise enable a stopped action
- **THEN** the authoritative stop takes precedence before dispatch and in-flight outcomes are reconciled

#### Scenario: A build client reconnects

- **WHEN** the client observes a sequence gap
- **THEN** restore ordered durable events before displaying terminal status and avoid repeating side effects

#### Scenario: A service projects growth

- **WHEN** the forecast crosses a plan threshold
- **THEN** distinguish unavailable capacity from billable units and state the cost assumptions
