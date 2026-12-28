# Marketplace Publishing Plan

These five candidate Claude Code packs are listed in proposed release order. The [current marketplace](../.claude-plugin/marketplace.json) lists `claude-skills` only.

## Packaging and acceptance

- Use the [public release checklist](emdash-os-open-source-plan.md) for license, privacy, validation and installation checks.
- Treat the files below as starting points. Include transitive references, local modules, fixtures and templates required at runtime. Resolve all paths inside the installed plugin.
- Give each pack its own `.claude-plugin/plugin.json` and catalog source. Declare the listed direct dependencies in the [manifest](https://code.claude.com/docs/en/plugins-reference) for clients that support them.
- Test each pack in isolation with its declared dependencies. Verify behavior with a missing dependency and document manual installation order for older clients.

## 1. `emdash-core`

Solo developers and small teams use the core workflow to plan, implement and verify changes.

- Start from `01-operating-system/`, `rules/always.md`, `rules/autonomous-engineering.md`, `rules/verification-loop.md` and `rules/monitor-orchestration.md`.
- No other proposed pack is required. Replace private host assumptions with explicit prerequisites.
- Verify that a failed check produces a useful failure report and prevents a completion claim.

## 2. `site-generator`

Freelancers and agencies turn a short brief into a researched site plan and a tested preview.

- Start from `15-site-generation/`, `rules/competitor-research.md`, `rules/source-site-enhancement.md` and `rules/i18n-by-demographics.md`.
- Require `emdash-core` for workflow and verification. Document template access, build tools and deployment permissions separately.
- Exercise a fixture brief through preview and verification. Check that missing deployment credentials leave the preview usable and production unchanged.

## 3. `cinematic-web`

Design teams add motion, typography and responsive layouts to a generated site.

- Start from `16-cinematic-website-prime-directive/`, `11-motion-and-interaction-system/`, `rules/image-quality.md`, `rules/text-contrast.md`, `rules/logo-contrast.md` and `rules/timeline-authenticity.md`.
- Require `site-generator`, which depends on `emdash-core`. Confirm all three load in a clean workspace.
- Check keyboard navigation, legibility and reduced motion with transitions enabled and disabled. Preserve access to content when animations fail.

## 4. `mcp-forge`

Platform teams generate and test MCP tools for supported OpenAPI 3.0 and 3.1 operations.

- Start from `bin/forge-skill-from-openapi.mjs`, `bin/validate-mcp-tools.mjs`, `forge-templates/`, `template/utils/mcp-error-response.ts` and imported helpers.
- Include `reference/mcp-server-hardening.md`, `reference/mcp-error-semantics.md` and `rules/eval-mock-mode-discipline.md`.
- Require `emdash-core` for verification. Specify the runtime, parser and generated server dependencies. Document skipped operations.
- Generate into an empty directory from a local fixture. Validate the tool list, mock success and failure responses and confirm invalid inputs stop before dispatch.

## 5. `superpowers-lite`

Small teams use a structured sequence for brainstorming, implementation, review and delivery.

- Start from `commands/process.md`, `reference/multi-harness-portability.md`, `rules/context-spillover.md`, `rules/extra-mile.md` and `rules/auto-integrate-recs.md`.
- Require `emdash-core` for orchestration and verification. Resolve each command reference against the packaged files.
- Exercise one change from brief to review. Confirm ownership, evidence and unresolved blockers survive a handoff.
