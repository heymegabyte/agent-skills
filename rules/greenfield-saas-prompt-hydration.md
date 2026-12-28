---
name: "greenfield-saas-prompt-hydration"
description: "Use when a short request describes a complete product or reference SaaS. Keep focused fixes and prototypes on the narrow route."
last_reviewed: 2026-12-14
priority: 2
pack: "core"
triggers:
  - "clone Notion"
  - "clone SaaS"
  - "build a complete SaaS"
  - "greenfield SaaS"
  - "reference product"
  - "hydrate prompt"
---

# Greenfield SaaS Prompt Hydration

Hydrate before execution. A short request for a complete product is a functional brief, not permission to skip discovery or ship only its signature screen.

## Entry point

Before research, architecture or code, set `AGENT_SKILLS_ROOT` to the catalog root, `PROJECT_ROOT` to the checkout and `ORIGINAL_REQUEST` to the verbatim request. Run with Node 24.

```bash
printf '%s' "$ORIGINAL_REQUEST" | node "$AGENT_SKILLS_ROOT/bin/emdash-hydrate-prompt.mjs" \
  --prompt-stdin --checkout "$PROJECT_ROOT" --cascade --format brief
```

- Use `--format explain` for diagnostics. Keep `--format json` private because it contains the original request. Hooks use the same library.
- A zero exit confirms intake only. Without an approved cascade the JSON is the hydration object. With one, inspect `hydrated` and `cascade`.
- Require the greenfield route, `decisionReadiness.architectureReady` and `decisionReadiness.architectAssignmentVerified` for the cascade.
- Use `--openspec-out <path>` with `--cascade` only under implementation authority and the [architect assignment contract](openspec-operating-contract.md).

## Classification

- Complete-product, greenfield or reference-clone request → hydrate → recursively research → deduplicate inventory → OpenSpec → dependency-ordered implementation → API/browser verification → independent gap review → close gaps.
- Focused defect, narrow change or explicitly scoped prototype → hydrate proportionately and remain on the focused-change route.
- Preserve the original request verbatim in the protected structured artifact. Redact secrets from readable output, explain output, remote context and telemetry.

## Research recursion

Treat the named product as a functional reference. Record edition/plan, date, source and whether behavior was documented, observed or inferred. Start with signature capabilities plus authentication/recovery, onboarding, workspaces, permissions, billing, notifications, support, data lifecycle, accessibility and operations. Expand by capability, persona, screen, object lifecycle, integration, failure and recovery. Every result identifies overlooked workflows and follow-up prompts; deduplicate into one canonical owner and disposition.

For sizable clones, hundreds of focused prompts and substantive requirements/scenarios are expected when the capability map warrants them. Volume is not a target by itself: every prompt must have a distinct objective, evidence, dependencies and expected output.

## Context providers

Prefer Serena for symbol discovery, Context7 for installed-version documentation, scoped Repomix for broad context in repositories we own, theme.tools for reusable web components/patterns, and install.doctor for reusable system configuration. Give optional providers a deadline and record the local fallback. Never claim unavailable tools or unverified reference behavior as evidence.

For local Repomix JSON packs, use an exact path allowlist with `--include`, a trusted `--config` with security scanning enabled, and a private `--output` path. Check the exit status and exact JSON `files` keys before use or sharing. Repomix 1.19.0 can exit successfully after excluding a detected file's contents and still expose its filename in the tree or summary. Set `output.directoryStructure` and `output.fileSummary` to `false` when those filenames must stay private. Keep scanner logs private.

## Workflow-resolution OpenSpec

Each workflow specifies actor/permission, entry point, actions, persisted effects, cross-surface effects, failure/retry/recovery, and observable scenarios. Maintain goal → capability → workflow → requirement → scenario → test → verification traceability. Architect assignment rules still apply.

## Completion

Derive golden-path tests before each slice, use the real backend/permission model, verify persistence after reload and cross-role effects, then audit routes, navigation, settings, dialogs and controls. An inert control or missing workflow reopens the owning requirement. Finish only when each in-scope workflow has evidence or one precise external blocker and an independent gap review finds no ready high-value gap.

Cross-links: `[[context-hydration]]` · `[[intent-complete-delivery]]` · `[[openspec-operating-contract]]` · `[[verification-loop]]`.
