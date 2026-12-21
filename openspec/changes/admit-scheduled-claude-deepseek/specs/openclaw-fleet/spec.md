## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Scheduled Claude DeepSeek graph execution

The fleet scheduler SHALL admit an explicit Claude DeepSeek graph route for the Claude runtime. The gateway SHALL require a model-specific private credential file and use the existing isolated worker and admitted graph socket.

#### Scenario: A Claude DeepSeek worker starts

- **WHEN** the gateway receives a model-matched admission and a staged Claude profile
- **THEN** the worker uses a generated single-account Claw Router configuration, RTK and the pinned Context Mode server
- **AND** the credential source stays outside the namespace and the staged configuration is removed during teardown

#### Scenario: A scheduled worker emits RTK receipts

- **WHEN** an admitted graph worker records RTK observations
- **THEN** the scheduler includes sanitized counters from the worker's run directory
- **AND** receipts bound to another run are excluded

#### Scenario: A persistent Claude gateway lacks its assigned credential

- **WHEN** the broker cannot provide the assigned gateway credential
- **THEN** service startup skips the gateway without opening its listener
- **AND** the runtime credential directory and any unneeded provider relay are removed
