## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Graph provider relays allow one approved destination

The graph provider relay SHALL allow CONNECT only to the HTTPS destination pinned by its host-selected provider. With no selector, the relay SHALL retain the Codex destination. Unsupported selectors SHALL prevent startup.

#### Scenario: A strict OpenCode worker uses the LiteLLM relay

- **WHEN** the host starts the relay with the LiteLLM selector
- **THEN** the relay permits only `llm.megabyte.space:443` and denies requests for any other authority before opening an upstream connection
