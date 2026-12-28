# Spec Delta

## Purpose

Prepare scoped project context and versioned evidence for engineering decisions. Preserve required reviews and connect each planned task to verifiable outcomes.

## ADDED Requirements

### Requirement: Prompts are hydrated before material execution
The system SHALL resolve applicable live repository context and emit a versioned hydration artifact before a material greenfield product request reaches research, specification, or implementation.

#### Scenario: Short product clone request
- **WHEN** the verbatim request is `clone Notion`
- **THEN** the artifact preserves that exact text and distinguishes explicit requirements, inferred product requirements, research findings, assumptions, conflicts and omissions

#### Scenario: Focused fix
- **WHEN** a request names a bounded defect and does not request a complete product
- **THEN** hydration uses the focused-change route and does not fan out a greenfield product inventory

### Requirement: Evidence is portable and safe
Consequential context SHALL have stable identifiers, provenance, confidence and inclusion reasons, and outbound artifacts SHALL redact secrets.

#### Scenario: Repeated hydration
- **WHEN** unchanged evidence is hydrated twice
- **THEN** its stable identifier is identical

#### Scenario: Sensitive environment or file value
- **WHEN** a discovered value resembles a credential or secret
- **THEN** readable, JSON, explain and tracing outputs contain a redaction marker rather than the value

### Requirement: Remote discovery degrades safely
Serena, Context7, Repomix and repository reuse checks SHALL use bounded deadlines and usable local fallbacks.

#### Scenario: Provider unavailable
- **WHEN** an optional remote or MCP-backed provider is unavailable or times out
- **THEN** hydration records the omission and continues with authoritative local context

### Requirement: Material research uses the canonical durable theme.tools rail
When hydration classifies research as `refresh` or `required`, the execution composition SHALL invoke the configured `theme-research` JSON-stdin broker, validate its scoped routable-evidence artifact, and perform a second canonical skill-router pass. Agent-skills SHALL remain a thin consumer and SHALL NOT implement provider execution, durable polling, source joins, or credential handling.

#### Scenario: Research is not needed
- **WHEN** hydration classifies the prompt as `none`
- **THEN** the broker is not invoked and the offline hook remains network-free

#### Scenario: Durable evidence completes or remains partial
- **WHEN** the broker returns a completed or partial run with a valid tenant/environment-scoped routable-evidence projection
- **THEN** the execution pipeline preserves readiness, citations, contradictions, budget status, and relevant routing IDs in the post-research pass without upgrading partial evidence to verified

#### Scenario: Evidence scope or integrity is invalid
- **WHEN** the returned artifact has another tenant/environment, malformed integrity, stale retention, missing source metadata, or an unapproved broker identity
- **THEN** decision readiness remains open and no post-research route is accepted

#### Scenario: Broker credentials
- **WHEN** the research rail invokes the broker
- **THEN** credentials are supplied only by host configuration and never appear in argv, stdin, stdout, prompts, artifacts, or diagnostics
