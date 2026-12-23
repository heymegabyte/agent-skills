---
name: "theme-tools-consumer-shell-and-json-render"
priority: 3
pack: "core"
description: Use when composing a consumer shell from theme.tools components and a json-render catalog.
triggers:
  - "compose a thin consumer shell"
  - "json-render consumer shell"
---

# theme.tools consumer shells and json-render

Build each application from the shared theme.tools catalog. Keep routes, bindings, content and product policy in the consumer.

## The mandate

- Inspect package names, exports and peer requirements. Theme.tools revision `a62dacb1c` declares `@theme-tools/ui`, `@theme-tools/themes` and `@theme-tools/testing`.
- It also declares `@theme.tools/blog`, `@theme.tools/catalog` and `@theme.tools/agent-ui`. Verify the target registry release before relying on any path.
- Use shared buttons, forms, navigation, layouts and states. Extend missing capabilities upstream under [storage guidance](theme-tools-first-storage.md).
- Import the verified UI stylesheet once and keep Worker-only code outside browser entry points.

## Catalog rendering

- Use json-render for agent-generated and data-driven views. Version the catalog, renderer and schema together.
- Bound payload size and node count before rendering. Validate the input shape, then call the installed `validateJsonRenderComponentTree(root, catalog, maxDepth)` helper where supported.
- Check the result's `valid` field. Reject unknown components, unsafe properties and malformed data. Show a recoverable error without exposing raw model content.

## Consumer build recipe

1. Resolve the latest qualified registry release and verify its imports, types and styles in a clean build.
2. Compose routes from shared components. Keep domain-specific decisions in the consumer.
3. Resolve actions against an allowlist. Validate URLs and action payloads and enforce current user and tenant permissions on the server.
4. Test valid, oversized, unsupported, stale and unauthorized inputs. Confirm failed renders produce no side effects.
5. Inspect imports and actual component behavior before treating any local wrapper as duplicate code.

## Catalog renderer blocked by dot-scope packaging (nuclear.megabyte.space, 2026-12-23)

The published `@theme-tools/ui` (hyphen) still imports unpublished `@theme.tools/*` (dot) peers, so `@theme-tools/ui/site-engine` (the `UniversalSite` json-render engine) and `/agent-ui` throw `ERR_MODULE_NOT_FOUND @theme.tools/auth`. Primitives + most of `/catalog`, `/c01`–`/c31`, `/editorial` tree-shake clear and work; the json-render ENGINE does not. Always `node -e "import('@theme-tools/ui/<subpath>')"` in the consumer before claiming a subpath is usable — an `exports` entry can still fail on a transitive unpublished peer. The full verified flow + the fix live in [[theme-tools-json-render-site-flow]].

## Reference incident (nuclear.megabyte.space, 2026-12-20)

The first pass duplicated navigation and cards. Reuse the shared primitives and contribute missing math and visualization features to theme.tools.
Verify package adoption in the actual consumer before declaring migration complete.

See [[theme-tools-json-render-site-flow]] (verified JSON→site flow), [canonical components](theme-tools-canonical-components.md) and [skill integration](theme-tools-skill-integration.md).
