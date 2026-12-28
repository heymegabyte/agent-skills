# theme-tools-skill-integration Delta Specification

## Purpose

Route reusable implementation to theme.tools and enforce the shared component and design approval rules across skills.

## ADDED Requirements

### Requirement: Every canonical skill routes through theme.tools ownership

Every canonical agent skill SHALL load the shared theme.tools integration contract and SHALL have a machine-readable mapping identifying applicable shared packages, product-owned concerns, and upstream contribution triggers. Reusable site/application code MUST be sourced from or contributed to theme.tools, while consumers retain only composition, configuration, content, routes, and thin bindings.

#### Scenario: A skill produces reusable application code

- **WHEN** any skill identifies a reusable component, template, hook, validator, workflow, integration, schema, or application utility
- **THEN** it searches the canonical catalog, reuses or extends the owning theme.tools package, verifies the shared artifact, and adopts it through a thin consumer rather than creating a sibling-project copy

### Requirement: Visual skills use ui.theme.tools and the Figma approval gate

Skills that create or materially modify visual UI SHALL search ui.theme.tools manifests and themes before implementation and SHALL require explicit approval of the current Figma artifact before material visual implementation.

#### Scenario: No approved current artifact exists

- **WHEN** a skill reaches material UI implementation without explicit approval of the current artifact
- **THEN** it may implement nonvisual contracts, data, tests, and view models but records the visual implementation as approval-blocked

### Requirement: Telemetry is shared and capability-driven

Every skill SHALL route applicable telemetry through `@theme.tools/telemetry`. Sentry server-side SHALL be the Worker baseline; PostHog, GA4, GTM, Langfuse, Cloudflare telemetry, Promptfoo, and site-specific adapters SHALL be enabled according to capability, consent, privacy, and product requirements rather than duplicated per project.

#### Scenario: A skill instruments product or AI behavior

- **WHEN** a skill emits runtime, product, acquisition, marketing, AI, evaluation, or site-specific evidence
- **THEN** it uses the canonical typed telemetry contracts, preserves correlation and redaction, enforces consent where required, keeps secrets server-side, and verifies delivery without treating installed SDKs as evidence

### Requirement: Generated skill surfaces remain synchronized

Generated Codex mirrors and forged provider skills SHALL inherit the canonical ecosystem contract, and validation SHALL fail when any supported skill lacks routing coverage or retains obsolete observability policy.

#### Scenario: A new skill is added

- **WHEN** a canonical or forged skill is introduced without a mapping or contract reference
- **THEN** repository validation fails before publication
