# Proposal: Harden routable research evidence

**Architect:** codex

**Architect Role:** assigned

## Why

Post-research skill routing verifies the outer digest but can accept a correctly rehashed artifact whose nested evidence lacks citations, source versions, bounded confidence, valid dates, or environment scope. Such an artifact must not be represented as validated research context.

## What Changes

- Add a standalone JSON Schema for the routable research artifact.
- Validate nested evidence, references, timestamps, budget state, tenant, and environment before selection.
- Permit bounded routing tags to influence the second pass through deterministic skill identifiers.
- Add adversarial tests proving malformed artifacts cannot affect routing.

