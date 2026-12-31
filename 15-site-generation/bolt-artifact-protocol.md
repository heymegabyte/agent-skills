---
name: "bolt-artifact-protocol"
description: "Bolt-style XML envelope protocol for projectsites.dev generator. Multi-file artifact emission, ordering rules, plan-first discipline, action types, runtime execution semantics."
updated: "2026-12-21"
---

# Bolt Artifact Protocol

## Contract

Use this proposed projectsites.dev profile only with an adapter that supports it. It packages a plan and complete source files in one ordered XML document. Verify the installed adapter and pinned template before generation. Treat all model output as untrusted data.

## Envelope Shape

```xml
<boltArtifact id="site-example" title="Example site">
  <boltAction type="file" filePath="PLAN.md">Home route. Two files including plan. Preserve the pinned shell.</boltAction>
  <boltAction type="file" filePath="src/data/title.ts"><![CDATA[export const title = "Arts & Letters";]]></boltAction>
  <boltAction type="shell">build</boltAction>
</boltArtifact>
```

This minimal data-only overlay assumes the pinned template imports the title. Escape XML text and attributes, or use CDATA for file bodies. Split any embedded CDATA terminator. Reject DTDs, external entities, unexpected attributes, nested actions and extra root content.

## Action types

- `file` carries a full file body and a preapproved relative destination. Keep credentials, manifests, lockfiles, automation and build scripts outside model control.
- `shell` is a legacy field name. Accept exactly one final marker with body `build` and no path. Map it to an operator-owned job. Never evaluate its text as a command.

## Ordering rules

Validate all actions before writing anything. Apply only approved changes in dependency order.

1. **`PLAN.md` first** — 200-token plan block: route tree, design-token diff vs template, media count, file count. Forces plan-first discipline.
2. Inspect the template-owned package manifest, lockfile and build configuration. Use the pinned package manager.
3. Verify static assets and generate any derivatives with trusted tooling.
4. **`src/index.css`** — design tokens before any component imports.
5. **`src/types/`** — shared types before components.
6. **`src/lib/`** + **`src/utils/`** — utilities before components.
7. **`src/components/`** — UI primitives before pages.
8. **`src/data/`** — `blog-posts.ts`, `services.ts`, etc. before pages.
9. **`src/pages/`** — pages last, after everything they import.
10. **`src/App.tsx` + `src/main.tsx`** — router + entry after all routes.
11. Request the isolated build with the final marker.

Reject missing imports and unsupported paths before publication.

## Plan-First Discipline (***FIRST ACTION ALWAYS***)

First `<boltAction>` MUST be `filePath="PLAN.md"` containing:

```markdown
# Plan

- Route tree: /, /about, /services, /contact, /blog, /blog/:slug, /privacy, /terms (+ {domain extras})
- Tokens: brand-50…950 OKLCH from logo, font-heading={font}, font-body={font}, mode={dark|light|auto}
- Media manifest: {N} images consumed ({M} hero variants, {S} section, {V} service, {B} blog hero)
- Blog posts: {N} typed-block entries (avg {avg} blocks/post)
- Files written: {N}
- Vite chunks: react-vendor, lightbox, motion, route-{name}
- Validators: validate-assets.mjs, validate-meta.mjs, validate-citations.mjs, validate-h1.mjs
```

Forcing plan as a real file (not comment, not chat message) — auditable post-build, version-controlled, visible to next iteration.

## Runtime semantics

1. Parse a single complete document with size, depth, file count and decoded-byte limits. Require the expected root, unique identifier and reviewed route plan.
2. Match each destination exactly against the trusted template allowlist. Reject absolute paths, traversal, backslashes, control characters, reserved names, duplicates and case or Unicode aliases. Reject symbolic links and linked ancestors.
3. Materialize into a fresh private sandbox with exclusive writes, immutable dependencies and no shared writable mounts. Enforce confinement at write time. A string prefix check cannot establish containment.
4. Use a pinned toolchain. Install locked dependencies from trusted inputs separately, with lifecycle scripts disabled unless individually reviewed. Execute generated code only in an isolated job with resource limits, no credentials, no host sockets and no default network access.
5. Run tests and [release gates](quality-gates.md). Bind the output digest to the reviewed inputs. Keep publishing in a separate authorized release job.

## Validation

Reject invalid output without side effects. Return sanitized field-level diagnostics and allow at most two generation retries. Validate the complete replacement each time.

| Fixture | Expected outcome |
| --- | --- |
| Document above with matching template | Admit the isolated build only |
| File before plan, nested action or second root | Reject before writing |
| Repeated path or link destination | Reject without modifying the checkout |
| Different shell text, multiple markers or action after build | Reject without spawning processes |
| Missing completion event or interrupted stream | Discard the candidate |
| Failed validator or incomplete evidence | Withhold publication |

## Streaming considerations

Buffer bounded deltas privately. Display counts as progress only. Require successful provider completion and complete XML before validation. Never install dependencies while a response is streaming.

## Cost and throughput

Use approved provider routing and current prices. Include input, output, cache charges, retries and sandbox usage. Cap concurrent jobs by tenant budgets and measured capacity. Track accepted cost per site before increasing parallelism.

## See also

- `~/.agentskills/15-site-generation/SKILL.md` — pipeline overview
- `~/.agentskills/15-site-generation/template-system.md` — template clone semantics
- `~/.agentskills/15-site-generation/quality-gates.md` — post-build validators
- `~/.agentskills/15-site-generation/validate-assets.mjs` — asset existence gate
- `heymegabyte/theme.tools/templates/master-site-template` — template source
