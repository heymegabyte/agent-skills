# Documentation as Code — reference templates

Adapt these templates to verified project facts under [the documentation rule](../rules/documentation-as-code.md).

## ADR format

```md
# NNNN — Title of Decision

**Status:** accepted | superseded-by NNNN | deprecated
**Date:** YYYY-MM-DD
**Deciders:** <actual decision owners>

## Context
One paragraph. What forced this decision? What constraints applied?

## Decision
One paragraph. What was decided, precisely.

## Consequences
- Positive: what becomes easier
- Negative: what becomes harder or is now locked in
- Neutral: notable side effects

## Alternatives considered
- **Alternative A** — why rejected
- **Alternative B** — why rejected
```

- File naming: `docs/decisions/0001-use-d1.md`. Zero-pad to 4 digits. Sequential. Never reuse a number.
- Write ADR **on the day** the decision is made.

## JSDoc on every exported symbol

```ts
/**
 * Validate a rollout percentage before evaluating a feature.
 * @param value - Whole percentage from 0 through 100
 * @returns The validated percentage
 * @throws {RangeError} For fractions and values outside the supported range
 * @example
 * rolloutPercent(0) // 0
 */
export function rolloutPercent(value: number): number {
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    throw new RangeError('Invalid rollout percentage');
  }
  return value;
}
```

## ARCHITECTURE.md structure

```md
# Architecture

## Overview
Two-sentence system description.

## Workers topology
- `worker/` — main API Worker (Hono), handles all authenticated + public API routes
- `worker/scheduled/` — Cron Trigger Workers for background jobs
- Durable Objects: `<Name>` — purpose, storage type (SQLite-backed)

## Data layer
- D1: `<db-name>` — schema overview, migration location
- KV namespaces: `<NAMESPACE>` — what it caches, TTL policy
- R2 buckets: `<BUCKET>` — what it stores, lifecycle rules

## Auth
Record the deployed provider, trust boundaries, session lifetime, tenant checks and machine identity policy.

## Payment rails
Name enabled payment flows, provider, webhook ownership and reconciliation. Omit this section when the product handles no payments.

## Key design decisions
Link each verified decision under `docs/decisions/`, including the applicable rollback constraints.
```

## Folder layout

```
repo-root/
  ARCHITECTURE.md
  docs/
    decisions/
      0001-use-d1.md
    migrations/
      0001-v1-to-v2-api.md
```
