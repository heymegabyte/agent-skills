## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: OMEN provides a persistent strict OpenCode graph gateway

OMEN SHALL run a token-authenticated loopback graph gateway backed by a separately scoped LiteLLM relay and revision-pinned strict worker profile. The gateway SHALL acquire its provider credential from the existing broker at service start into a private runtime directory.

#### Scenario: The operator stops the graph gateway

- **WHEN** its dedicated services stop
- **THEN** the listener and runtime credential are removed without stopping the existing OpenClaw services
