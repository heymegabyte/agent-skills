---
name: 'universal-competitor-api-backwards-compatibility'
last_reviewed: 2026-11-22
superseded_by: null
priority: 2
pack: 'core'
triggers:
  - 'compat'
  - 'backwards compatibility'
  - 'competitor'
  - 'api'
  - 'sdk'
---

# Universal Industry Competitor API Backwards-Compatibility & Upstream Test Retrofit Mandate

For each relevant competitor record the supported version, documented contract and gaps. Publish only verified compatibility claims.

## 1. Universal Competitor & De Facto Standard Compatibility By Default

- Inventory methods, paths, SDK defaults, pagination, errors, retries, idempotency and streaming. Preserve canonical `/api/v1/*` behavior.
- Give conflicting contracts separate base URLs or namespaces. Test unambiguous dispatch, malformed input and unsupported operations. Return documented errors without pretending success.

## 2. Canonical `@theme.tools/*` Shared Compatibility Solution Across Estate Projects

- Own reusable adapters in the relevant `@theme.tools/*` package. Products supply bindings, tenant policy and route composition.
- Validate input, scopes, token audience and resource ownership before dispatch. Never forward vendor credentials or accept arbitrary upstream targets.
- Map MCP aliases to the same authorized operations. Validate tool schemas and error envelopes independently of HTTP.

## 3. Retrofit Official Upstream Competitor Test Suites

Pin the upstream revision and review license, attribution and fixture rights before importing tests. Where reuse is unavailable, author original contract cases from public specifications. Replace live credentials and private data with deterministic fixtures.

## 4. 100% Compatibility Unit Coverage & Massive Parallel Cloudflare Browser Run E2E Golden Paths

- Target 100% unit coverage for routers, translators, normalizers and alias dispatch. Run Vitest offline with success, error, cross-tenant denial and replay cases.
- Target at least 90% end-to-end coverage of the inventoried surface through Browser Run. Report covered operations, denominator, exclusions and failures.
- Bound concurrency and isolate synthetic tenants. Verify the authorized production release with safe journeys. Keep destructive and billable cases offline.
