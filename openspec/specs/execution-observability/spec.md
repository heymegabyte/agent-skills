# execution-observability Specification

## Purpose

Provides one privacy-aware execution graph across planning, orchestration, providers, source control, deployments, and verification.

## Requirements

### Requirement: Execution identity propagates end to end

Every execution SHALL propagate stable company, project, issue, run, agent, skill, provider, budget, source, and deployment correlation fields where applicable.

#### Scenario: Work reaches production

- **WHEN** an issue produces a verified deployment
- **THEN** an operator can traverse from the Paperclip issue to agent execution, source commit, deployment receipt, and verification evidence

### Requirement: Telemetry uses a versioned common envelope

Spans, events, logs, and receipts SHALL use a versioned schema compatible with OpenTelemetry semantic conventions where applicable.

#### Scenario: A new provider adapter is added

- **WHEN** the adapter emits execution telemetry
- **THEN** its common identity, timing, outcome, and cost fields validate against the shared envelope

### Requirement: Sensitive content is excluded by default

Telemetry SHALL exclude secrets, credentials, raw prompts, raw tool arguments, private response bodies, and unrestricted source content unless an explicit safe collection policy applies.

#### Scenario: Tool arguments contain a token

- **WHEN** an exporter receives fields matching secret-redaction policy
- **THEN** the sensitive value is removed before persistence or transmission

### Requirement: Observability failure does not strand execution

Optional telemetry export SHALL use bounded timeouts and circuit breaking while retaining a local execution receipt.

#### Scenario: External trace collector is unavailable

- **WHEN** export exceeds its timeout or open circuit policy
- **THEN** execution continues, the local receipt marks export degradation, and no unbounded retry occurs
