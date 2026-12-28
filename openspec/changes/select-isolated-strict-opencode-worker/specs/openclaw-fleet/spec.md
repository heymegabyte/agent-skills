## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Host configuration selects one isolated graph worker

The gateway SHALL match only the model in its private host configuration and pass that model to the isolated worker. Strict OpenCode SHALL require its own staged profile and private LiteLLM credential. Credential contents SHALL be absent from command arguments and removed with the disposable worker home.

#### Scenario: A request names a different model

- **WHEN** a graph attempt names a model other than the configured worker model
- **THEN** the harness rejects the attempt before it consumes the admission

#### Scenario: A strict worker lacks scoped credentials

- **WHEN** the strict OpenCode worker lacks a valid private LiteLLM credential file
- **THEN** the worker fails before starting the provider client
