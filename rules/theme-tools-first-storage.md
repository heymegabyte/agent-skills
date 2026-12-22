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

- **Never ask to take over theme.tools.** It IS taken over. Carry out scoped work under standing authorization. Verify target, registry and release ownership before writing.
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

## Safe extraction

- Inspect existing package homes, workspace discovery, root build references, release configuration and lockfile. Extend the closest supported package first.
- Check active writers and index state before editing. Use an isolated checkout when owners overlap. Review only intended paths and any required shared updates.
- Check the complete staged diff before committing. On divergence, fetch and inspect competing changes before integrating and rerunning checks.

## Release and adoption

- Separate browser and Worker exports. Check type resolution, client bundles, package contents, changesets and installation in a clean consumer.
- Publish the tested artifact through the approved hosted repository. Verify its exact name, version and integrity through the consuming registry.
- Refresh compatible dependency ranges and lockfiles. Test affected consumers before rollout. A source commit alone does not establish adoption.

## Reference incident (browse.company → theme.tools, 2026-12-14)

The recorded extraction of `packages/webgl-background/` at `43bb3e3a6` avoided unrelated integration edits.
Recheck publication and consumer versions independently before relying on that historical example.

## Cross-links

`[[dogfood-theme-tools-main-and-logo-registry]]` · `[[theme-tools-canonical-components]]` ·
`[[theme-tools-skill-integration]]` · `[[one-canonical-seam]]` · `[[agent-provider-policy]]` ·
`[[complete-saas-before-first-review]]` · `[[subtraction-first]]` · `[[interconnectedness]]`.
