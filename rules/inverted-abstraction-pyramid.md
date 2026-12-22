---
last_reviewed: 2026-12-21
superseded_by: null
name: "inverted-abstraction-pyramid"
priority: 2
pack: "backend"
triggers:
  - "abstraction"
  - "middleware"
  - "generic"
  - "reusable"
  - "shared util"
  - "base class"
  - "generic handler"
---

# Inverted Abstraction Pyramid

Keep shared infrastructure focused on cross-cutting contracts. Put domain decisions with the feature that owns them.

## Rules

- Use the established shared library for reusable capabilities. Check actual consumers and public exports before creating a new abstraction.
- In a thin product shell, keep routes, bindings and domain composition local. Follow [shared ownership](theme-tools-first-storage.md) for transferable behavior.
- Share a mechanism when its invariants and failure modes match. Similar code alone cannot establish a common contract.
- Treat size thresholds as review signals. Inspect shared utilities around 100 lines and middleware around 200 lines for unrelated decisions.

## Correct patterns

- Middleware establishes verified request context, runs common protections and passes control onward. Keep tenant-specific decisions in the feature.
- Check credentials and permissions separately. Enforce resource ownership on every lookup, including cached paths.
- Keep validation, business rules, persistence and external effects testable separately. Define retry and recovery behavior before sharing a mutation.
- See the [scoped lookup example](../reference/inverted-abstraction-pyramid.md) for failure separation and a runnable fixture.

## Anti-patterns

- Avoid generic wrappers that require callers to duplicate validation, identity checks or error conversion.
- Never convert downstream failures into authentication errors or expose raw error details to users.
- Separate genuinely different provider contracts. Share common storage and retry behavior after verifying each provider's semantics.

## Checklist

- Identify the owner and consumers. Check schema, runtime and public contracts, then test allowed, denied and unavailable paths.
- Verify migrations against current callers before removing an existing entry point.
- Follow [feature modules](feature-module-architecture.md), [Hono](hono-api.md) and [Zod](zod-everywhere.md).
