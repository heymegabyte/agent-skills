# Proposal: Integrate every agent skill with theme.tools

**Architect:** codex

**Architect Role:** assigned

## Problem

The canonical skills mention theme.tools inconsistently and usually only through generic end-of-round boilerplate. They do not reliably route agents through the ui.theme.tools catalog, identify package ownership, keep consumers thin, contribute missing reusable capabilities upstream, or adopt the canonical telemetry rails. Several observability references also retain a superseded solo-tier rule that omits the estate-wide server-side Sentry baseline.

## Outcome

- Establish one concise ecosystem contract for catalog-first reuse, package routing, upstream contribution, immutable consumer adoption, conditional Figma approval, browser/server boundaries, and verification.
- Give every canonical skill an explicit route to that contract and a task-appropriate package mapping without copying large policy prose into every context.
- Route PostHog, Langfuse, Sentry, GA4, GTM, Cloudflare telemetry, Promptfoo, and site-specific analytics through `@theme.tools/telemetry` with consent, redaction, correlation, and fail-open requirements.
- Update forge/generator surfaces so generated skills inherit the same contract.
- Add semantic validation proving complete coverage and rejecting obsolete observability guidance.

## Scope and ownership

- `agent-skills`: canonical rules, mappings, skill references, generators, validation, and generated adapters.
- `theme.tools`: reusable runtime/UI/telemetry capabilities. Existing `@theme.tools/telemetry` is reused and extended only for demonstrated generic gaps.
- `install.doctor`: reusable account, secret, and host provisioning.
- Consumers: product-specific policy, content, routes, configuration, and thin adapters.

This change does not authorize production analytics account creation, secret mutation, deployment, or material UI implementation without a current approved Figma artifact.
