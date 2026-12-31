---
priority: 3
pack: "core"
triggers: ["theme.tools package", "theme.tools export", "theme.tools integration", "shared telemetry contract", "install.doctor", "system bootstrap", "host setup", "host snapshot", "host snapshots", "hourly Git backup", "hourly Git backups", "hourly Git snapshots", "Healthchecks monitoring"]
name: theme-tools-skill-integration
description: "Use when checking theme.tools reuse and consumer adoption, install.doctor bootstrap or reviewed host backups with Healthchecks."
alwaysApply: true
---

# Theme.tools skill integration contract

Every skill applies this contract proportionally to its task. Read `config/theme-tools-skill-map.json` for the skill's preferred packages, consumer boundary, and contribution triggers.

## Default ownership across skills

- Use theme.tools as the design system and shared code home. Start nearly every new website and SaaS from `templates/master-site-template`. Preserve existing projects.
- Compose `src/site.json` using the [json-render.dev workflow](theme-tools-json-render-site-flow.md). Prefer options, then shared templates, then new shared elements. Keep product shells thin.
- Store reusable bootstrap, service definitions and custom system scripts in install.doctor. Record machine-specific setup, dependencies, restore instructions and approved configuration in private `<host>.megabyte.space`.
- Use host IDs macos, legion, omen, zen, proxmox, coolify, pbs, opnsense and haos. Verify actual identity independently. Never infer the live hostname from a repository name.
- Follow install.doctor `docs/REVIEWED-HOST-SNAPSHOTS.md`. Use one hourly scheduler per host and a dedicated Healthchecks check. Verify remote acknowledgement even on unchanged runs.
- Send empty start, success or failure pings. Exclude secrets, logs, raw appliance exports and unreviewed files. Require current exports and a restore drill. Record missing pings separately from backup failure.

## Reuse and contribution sequence

1. Search package exports, ui.theme.tools component/docs manifests, themes, templates, and tests before designing a local implementation.
2. Import the narrowest stable `@theme.tools/*` or `@theme-tools/*` entrypoint. Keep server credentials and execution code out of browser bundles.
3. For shared changes, implement and test the change in `heymegabyte/theme.tools` first. Update the owning library, public package exports, types, and relevant stories or documentation. Adopt the change through that library in affected consumers in the same deliverable.
4. Consumers own product policy, content, routes, bindings, and thin configuration. They do not own reusable components, templates, hooks, validators, workflows, integrations, schemas, or application utilities.
5. Reusable host/account/secret provisioning belongs in install.doctor. Shared agent behavior belongs here in agent-skills.

Do not manufacture a shared abstraction when evidence shows the work is truly product-specific. Record that classification and proceed locally.

## When a consumer is missing an export

- Check current theme.tools main and the consumer’s installed version. If the capability already exists upstream, use the library release that contains it. Fix missing exports, styles, types, dependencies, or packaging in theme.tools.
- During development, an explicit workspace link to the upstream package is fine. Keep imports on public package paths such as `@theme-tools/ui/coming-soon`. Do not copy source files, assemble a private subset, patch installed files, or silently resolve a developer’s checkout.
- Use the official release or an artifact built by the library’s own packaging process. Update the consumer dependency and lockfile. Verify a clean frozen install without a sibling checkout, including type checking, tests, the production bundle, and any required styles. Record the upstream revision and resolved artifact.
- If distribution is blocked, report the missing upstream artifact and keep release verification open. A passing linked development build proves local integration only.

For shared package artifact qualification and registry outages, use the
[package release procedure](../08-deploy-and-runtime-verification/changelog-and-releases.md#package-artifact-qualification).

## Visual work

- Search ui.theme.tools before creating or copying components. Preserve existing renderer contracts and package boundaries.
- Review new or materially changed UI in a browser at representative desktop and mobile widths. Fix observed issues and recheck before release.
- Implement the responsive UI with real theme.tools components and verify it with keyboard and browser checks.
- Reusable UI must include applicable loading, empty, partial, error, denied, reconnect, responsive, keyboard, and reduced-motion states.

## Shared telemetry and site-specific analytics

Use `@theme.tools/telemetry`; do not hand-roll SDK initialization in sibling projects.

| Rail | Canonical responsibility |
|---|---|
| Sentry | Server-side Worker errors, traces, releases, and safe fingerprints; baseline for every Worker |
| PostHog | Product events, experiments, feature exposure, and consented replay |
| GA4 | Acquisition and key-event reporting where the product/site requires it |
| GTM | Consented marketing/vendor tag orchestration where required |
| Langfuse | AI, LLM, and agent spans with a strict 2500 ms fail-open boundary |
| Cloudflare | Runtime, routing, Worker, Queue, storage, and infrastructure evidence |
| Promptfoo | Model/prompt evaluation evidence, not production runtime truth |
| Site-specific | Typed adapters and configuration behind the same consent, redaction, correlation, and delivery contracts |

- Capability and consent determine enabled rails; missing configuration disables a rail safely.
- Cookie-free does not mean consent-free. Evaluate GPC, region, purpose, autocapture/replay, and site policy.
- Correlate rails with approved trace/session identifiers; never place raw secrets, tokens, prompts, message contents, or unnecessary PII in events.
- Installed SDKs are not verification. Prove delivery, deduplication, redaction, CSP behavior, consent transitions, and disabled/failure behavior.

## Completion gate

Verify the shared package, consumer adoption, removal of superseded local code, browser/server boundaries and observability delivery. Record explicit links as development evidence only. Require the immutable artifact for release. Report simulation, sandbox, staging and production evidence separately.
