# Shared platform policy version 2 delta

## Purpose

Keep shared platform code under one owner and separate customer inference from internal agent routing.

## ADDED Requirements

### Requirement: one reusable implementation authority

The platform policy SHALL identify the `heymegabyte/theme.tools` repository and its immutable packages as the sole authority for all reusable implementation, including UI components, while identifying `ui.theme.tools` only as the generated Storybook, documentation, manifest, catalog, and review surface.

#### Scenario: an agent needs a missing reusable component

- **WHEN** a consumer lacks a reusable visual or nonvisual capability
- **THEN** the agent implements and releases it from theme.tools, documents it at ui.theme.tools when visual, and consumes an immutable artifact rather than editing hosted catalog output or copying source locally

### Requirement: scoped product inference and internal provider policy

The platform SHALL support the Cloudflare-native `@theme.tools/ai-gateway` product capability derived from legally reusable LiteLLM contracts while keeping internal subscription-CLI and OpenCode/DeepSeek routing policy separate and unchanged.

#### Scenario: product gateway capability is selected

- **WHEN** a product needs compatible inference routing, budgets, fallbacks, guardrails, or telemetry
- **THEN** it consumes the verified Cloudflare-native shared package under license/runtime/cost gates and does not thereby route internal Claude/Codex work through paid APIs or expose internal gateway credentials

### Requirement: retired product surfaces with preserved infrastructure

System Services and obsolete Hosting UI SHALL be removed as product navigation, screens, routes, shortcuts, screen-only permissions, help references, and parity claims while useful infrastructure remains available through named supported task-oriented paths.

#### Scenario: migration inventory contains a retired surface

- **WHEN** OnePrompt reconciles a ProjectSites System Services or generic Hosting entry
- **THEN** the product surface is explicitly retired with tested route behavior and each retained infrastructure capability is mapped to Automations, Integrations, site publishing/deployment/domain controls, API/Settings, or operator status without recreating the old concept

### Requirement: nine-command convergence interface

The convergence policy SHALL require exactly `install`, `start`, `status`, `logs`, `once`, `pause`, `resume`, `stop`, and `verify`, with durable intent, inert installation, truthful evidence, bounded work, and single-writer fencing.

#### Scenario: command contract is validated

- **WHEN** the machine-readable platform policy or generated guidance is checked
- **THEN** all nine commands appear once in canonical order and missing, extra, renamed, or duplicated lifecycle commands fail validation

### Requirement: exclusive convergence ownership split

Agent-skills SHALL own policy; theme.tools SHALL own shared controller/contracts/SQLite/migrations/tests; OnePrompt SHALL own thin product CLI/worker/prompt/check/deploy/evidence policy; and install.doctor SHALL own portable service-manager lifecycle and legacy adoption for `tools.theme.oneprompt.converge`.

#### Scenario: a repository proposes convergence behavior

- **WHEN** implementation places a shared state machine in OnePrompt, product deployment policy in theme.tools, a parallel desired-state file in install.doctor, or runtime service state in agent-skills
- **THEN** ownership validation rejects the design and directs the behavior to its canonical owner

### Requirement: one convergence state and service identity

The canonical local SQLite database SHALL be the only desired-mode and ownership authority and `tools.theme.oneprompt.converge` SHALL be the only managed logical service identity after explicit migration.

#### Scenario: legacy label or pause file remains authoritative

- **WHEN** validation finds the legacy service identity or file-based pause/stop/heartbeat state treated as current authority
- **THEN** convergence remains incomplete until recoverable adoption retires it without starting a second writer or weakening operator intent

### Requirement: executable schema-version-two validation

The policy validator SHALL accept the complete current schema version 2 contract and reject old, future, malformed, or semantically contradictory contracts with stable actionable errors.

#### Scenario: unsupported schema control

- **WHEN** a test changes a valid schema-v2 fixture to version 1 or version 3
- **THEN** validation rejects it as unsupported, while the unchanged current schema-v2 fixture passes all scope, rule, ownership, inference, retirement, command, responsibility, provenance, and distribution checks

### Requirement: policy evidence is not runtime evidence

Policy publication and validation SHALL remain distinct from shared-package release, consumer acknowledgement, application deployment, live service adoption, and host synchronization.

#### Scenario: canonical policy checks pass

- **WHEN** repository policy tests and generated-skill checks are green
- **THEN** the result may be reported as policy-wiring evidence only and no product, package, service, or host is claimed verified without its own immutable evidence
