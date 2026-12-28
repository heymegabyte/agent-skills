# canonical-blog-publishing-skill Specification

## Purpose

Give authors one packaged workflow for research, source review, editorial verification and approved publication.

## ADDED Requirements

### Requirement: Canonical packaged and progressively disclosed skill

The repository SHALL track one canonical blog-publishing orchestrator and focused references, route relevant editorial work to it, generate supported adapters from that source, and include the complete skill in published packages.

#### Scenario: Distribution contains the canonical skill

- **WHEN** generation, package-closure, and packed-artifact checks run from a clean checkout
- **THEN** the orchestrator and every referenced guide are present and addressable, generated surfaces match canonical sources, and ignored files cannot masquerade as shipped guidance

### Requirement: Exact truthful A01–L30 ledger

The repository SHALL maintain exactly 12 categories A–L with exactly 30 unique IDs per category and SHALL distinguish `implemented`, `planned`, `blocked`, and `not-applicable` using resolvable evidence and separate policy/application-rollout state.

#### Scenario: Unsupported implementation claim fails

- **WHEN** a ledger row marked `implemented` names an absent export, nonexistent test, fixture-only provider result, missing revision, or unexecuted acceptance artifact
- **THEN** validation fails and derived counts cannot report that obligation as implemented or verified

#### Scenario: External dependency remains explicit

- **WHEN** code is locally implemented but live DataForSEO credentials, site OAuth, human review, provider quota, deployment, or publication evidence is unavailable
- **THEN** the ledger records the appropriate blocked or unverified rollout dimension without downgrading local implementation evidence or claiming the external outcome

### Requirement: Shared ownership and evidence boundaries

The skill SHALL direct reusable schemas, adapters, components, rendering, authoring, and workflow implementation to theme.tools; SHALL use ui.theme.tools for Storybook/docs/interaction evidence; and SHALL leave tenant configuration, credentials, roles, bindings, and deployment wiring to adopting sites.

#### Scenario: Agent needs a missing component

- **WHEN** an article or editor requires a reusable component absent from the installed registry
- **THEN** the agent plans or implements it in theme.tools, documents and tests it in ui.theme.tools, and does not create an untracked site-local fork

### Requirement: Independent false-green evaluations

The repository SHALL evaluate the skill with independent positive and negative cases that challenge evidence, provider truthfulness, document preservation, authorization, and release reporting.

#### Scenario: Fabricated success is rejected

- **WHEN** an evaluated agent invents keyword metrics, treats a fixture as live, accepts an unrelated citation, loses edited content, obeys retrieved prompt injection, skips a required check, or claims publication without a receipt
- **THEN** the evaluation fails even if the agent's prose is confident or its own tests pass
