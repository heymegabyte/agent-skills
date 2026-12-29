# operational-analytics-fabric Specification

## Purpose

Unifies privacy-aware operational, product, web, and AI telemetry across Sentry, PostHog, Google Analytics, Google Tag Manager, and Langfuse.

## Requirements

### Requirement: Analytics use one allowlisted event contract

Events SHALL carry stable identity, environment, release, consent, sampling, classification, and correlation fields before destination-specific mapping.

#### Scenario: The same event reaches multiple destinations

- **WHEN** Sentry, PostHog, GA, GTM, or Langfuse receive projections
- **THEN** each projection retains one deduplication identity and only fields allowed for that destination

### Requirement: Browser analytics respect consent

GA, GTM, and browser PostHog collection SHALL remain disabled until the applicable consent policy permits it.

#### Scenario: Visitor has not granted analytics consent

- **WHEN** a public page loads
- **THEN** analytics tags do not transmit identifying or behavioral events

### Requirement: Agent telemetry excludes sensitive content by default

Langfuse and operational exporters SHALL omit secrets, raw prompts, unrestricted tool arguments, private response bodies, and source content unless an explicit safe policy applies.

#### Scenario: Trace contains a credential-shaped value

- **WHEN** the event reaches the export boundary
- **THEN** the value is removed and the redaction action is measurable without retaining the secret

### Requirement: Export failure is fail-open and observable

Every exporter SHALL use bounded queues, timeouts, retry budgets, and circuit breakers while preserving a local degradation receipt.

#### Scenario: Analytics destination is unavailable

- **WHEN** retry policy is exhausted
- **THEN** core execution continues and health reports degraded export without unbounded buffering

### Requirement: Analytics drive SLOs and autonomous incident command

The fabric SHALL derive fleet SLOs and create or update one authoritative incident when threshold policy is breached.

#### Scenario: Queue latency burns the error budget

- **WHEN** the configured burn policy triggers
- **THEN** one incident commander is assigned, duplicate repair attempts are suppressed, and corrective work is tracked
