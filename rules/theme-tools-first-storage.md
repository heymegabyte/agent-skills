---
name: "theme-tools-first-storage"
priority: 3
description: Use when placing reusable code or updating published theme.tools dependencies.
triggers:
  - "where to store reusable code"
  - "track published package versions"
pack: "core"
---

# theme.tools-First Code Storage — Store Most Code There, Consume Latest, Never Re-Ask

`heymegabyte/theme.tools` is the estate's **owned, canonical home for most reusable code**. This is
a STANDING directive — the takeover is done; never ask to take it over again. Store reusable code in
theme.tools by default, keep consumer repos thin, and have consumers track the LATEST published
version so they stay current. (Brian directive 2026-12-14, re-affirmed; the operational companion to
`[[dogfood-theme-tools-main-and-logo-registry]]` + `[[theme-tools-canonical-components]]`.)

## The standing rules

- **Never ask to take over theme.tools.** It IS taken over. Treat write/extract/publish authority as
  already granted — commit reusable code there without seeking permission (the same way prod deploys
  are pre-authorized per `[[brian-preferences]]`).
- **Store most code in theme.tools, by default.** Any component, hook, library, validator, workflow,
  adapter, engine, or utility that a second site/app could reuse belongs in a `@theme.tools/*` package —
  not re-implemented per repo. Consumer repos are thin structural shells composing domain-specific glue
  (routes, bindings, content, config) around the shared packages (`[[one-canonical-seam]]`).
- **Consumers track the latest published release.** Compare the configured registry’s `latest` tag with the
  installed version. A semver range and a lockfile can retain an older release.
- Update the dependency range and lockfile together when needed. Review breaking changes, rebuild and verify
  affected consumers before rollout. Avoid copied sources and local tarballs. See `[[complete-saas-before-first-review]]`.
- **Always delegate DeepSeek-able throughput work to OpenCode.** Any bounded, well-specified
  implementation unit (mechanical extraction, packaging to conventions, tests, migrations, docs,
  refactors) routes to OpenCode+DeepSeek whenever it can reduce premium-model token usage — preserve
  Claude/Codex quota for architecture, judgment, and review (`[[agent-provider-policy]]`).

## The safe landing pattern (extract INTO theme.tools without fighting concurrent sessions)

- A new reusable package lands as a **new, disjoint `packages/<name>/` dir** — the workspace globs
  `packages/*`, so a new package auto-registers with **zero** edits to any shared root file
  (`pnpm-workspace.yaml`, root tsconfig). That keeps it collision-free even when another session holds
  uncommitted changes elsewhere in the tree.
- Commit with **path-scoped staging** (`git add packages/<name> .changeset/<name>.md`) — NEVER
  `git add -A`/`-a` — so a concurrent session's dirty files are never swept in. Push fast-forward;
  rebase-on-reject (disjoint files → no conflict). Mirror a sibling package's `package.json`/`tsconfig`
  conventions; add a changeset; typecheck the one package (reuse root `node_modules`, no reinstall).
- Keep the browser/server boundary clean — a React component and a Worker handler are separate packages
  or separate subpath exports, never mixed (`[[theme-tools-skill-integration]]`).
- `git commit` needs no registry token; **npm/Nexus publish** is the separate step that unblocks
  consumption-at-latest. Land code first; publish when the registry token is available.

## Reference incident (browse.company → theme.tools, 2026-12-14)

Brian re-fired a `/goal` to take over theme.tools and store most code there. Shipped the doctrine to all
four global prompts, then physically executed the first extraction: `@theme.tools/webgl-background` v0.1.0
(the cinematic WebGL plasma background) landed on theme.tools `origin/main` (`43bb3e3a6`) as a new disjoint
`packages/webgl-background/`, path-scoped-committed, while a concurrent session's 105 uncommitted
`packages/integrations/` files were left untouched. browse.company (decoupled during a version-drift)
consumes the published packages at latest once the Nexus publish token unblocks publishing.

## Cross-links

`[[dogfood-theme-tools-main-and-logo-registry]]` · `[[theme-tools-canonical-components]]` ·
`[[theme-tools-skill-integration]]` · `[[one-canonical-seam]]` · `[[agent-provider-policy]]` ·
`[[complete-saas-before-first-review]]` · `[[subtraction-first]]` · `[[interconnectedness]]`.
