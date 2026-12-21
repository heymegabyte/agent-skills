## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Claude DeepSeek provider relay

The host-owned relay SHALL restrict the explicit Claude DeepSeek selector to an exact CONNECT authority of api.deepseek.com:443 and preserve the existing Codex and LiteLLM routes.

#### Scenario: A worker uses its pinned DeepSeek authority

- **WHEN** an isolated worker connects through the Claude DeepSeek relay to api.deepseek.com:443
- **THEN** the relay forwards the TLS connection to the pinned host
- **AND** it denies other authorities and ports before opening an upstream connection
