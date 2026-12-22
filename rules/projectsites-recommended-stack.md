---
last_reviewed: 2026-06-29
superseded_by: null
priority: 2
pack: core
triggers:
  - "projectsites"
  - "stack"
  - "package"
  - "library"
  - "tooling"
  - "selected package"
paths:
  - "concern:cloudflare-workers"
  - "org:website_build"
---

# ProjectSites.dev — Selected Package Policy

Use the [Cloudflare platform policy](projectsites-cloudflare-first.md) and [package registry](package-preference-registry.md). Verify package availability, exports and versions in the target project.

## Selected packages

- Backend APIs use Hono, Zod, Drizzle and the approved OpenAPI integration. Keep one schema source and one route registration path.
- Preserve established contracts for OpenFGA, OpenFeature, CloudEvents and Effect where applicable.

## Builder and admin UI

- Follow [frontend stack](frontend-stack.md) for every route. Build with React 19, Vite, TanStack Router and the shared theme.tools catalog.
- Use shared adapters for Plate, React Flow, Monaco, Shiki or TanStack Virtual when justified by the feature. Load heavy editors only where needed.
- Keep Storybook for component review. Use [migration guidance](shadcn-design-system.md) for existing shadcn or Radix controls.

## Search and services

- Prefer Orama for small public child-site indexes. Measure the bundle and search latency. Never ship restricted records in a public index.
- Use Cloudflare AI Search for approved platform retrieval with tenant boundaries and authorization. Keep transactional lookups in the authoritative store.
- Match MCP, OpenTelemetry, Langfuse and server-side Sentry integrations to the runtime. Keep internal LiteLLM routing separate from product traffic.

## Companion package rule

- Add companions only for a demonstrated need. Check exports, peer ranges, edge compatibility, licensing and bundle impact.
- Pair Drizzle Kit with the approved Drizzle version and use the supported React bindings for each editor or virtualization library.

## Do not add

- Duplicate UI kits, framework shells, speculative infrastructure, competing schema generators or placeholder integrations.

## Implementation rules

- Keep static sites storage-free when possible. Use the workload-specific allocation policy before introducing a database.
- Validate input, enforce authorization and verify Turnstile server-side for public submissions. Sanitize untrusted rich content for its output context.
- Verify real delivery and error handling with isolated fixtures. Record dependency versions, release evidence and recovery options.

## See

Check the target repository's package manifests, lockfile and current stack decisions alongside [shared platform guidance](platform-shared-capabilities.md).
