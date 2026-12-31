---
name: "build-and-slice-loop"
description: "Use when implementing a vertical slice or iterating on a feature."
metadata:
  version: "2.2.0"
  updated: "2026-12-29"
  effort: "high"
  model: "sonnet"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - admin-dashboard.md
  - ai-chat-widget.md
  - blog-and-content-engine.md
  - build-breaking-rules.md
  - chat-native-dashboard.md
  - contact-forms-and-endpoints.md
  - copilot-and-ai-features.md
  - custom-error-pages.md
  - data-tables.md
  - domain-provisioning.md
  - easter-eggs.md
  - empty-states-and-loading.md
  - file-uploads-and-storage.md
  - internationalization.md
  - keyboard-shortcuts-and-command-palette.md
  - microcopy-library.md
  - notification-center.md
  - onboarding-and-first-run.md
  - parallel-swarm-planning.md
  - pre-digested-builds.md
  - pwa-kit.md
  - realtime-and-websockets.md
  - rich-text-editor.md
  - site-search.md
  - stripe-first-donations.md
  - web-manifest-system.md
  - webhook-system.md
priority: 2
pack: "core"
stage: stable
triggers:
  - "build feature"
  - "implement"
  - "slice"
paths:
  - "src/**"
  - "apps/**"
  - "e2e/**"
  - "package.json"
---

# 06 — Build and Slice Loop

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2300 -->

Deliver a working user outcome through each affected layer. Start new sites at the homepage. Scope repairs to the affected journey.

## Vertical-slice principle

Write a failing example for the outcome before implementation. Give one owner each independent OpenSpec change through verification.

## Homepage FIRST (new sites)

- Start with the hero, navigation, footer and real content. Match metadata, OG card and structured data to the visible page.
- Follow `rules/website-build-doctrine.md` for the initial authorized release. Use the release checks below.
- For OnePrompt, render the cached theme.tools shell in an isolated preview iframe while independent work runs.
- Per `rules/event-sourced-build-progress.md`, one assembler applies versioned, typed slot patches. Content-only changes need no rebuild. Preview evidence expires at promotion.

## Anti-placeholder (NON-NEGOTIABLE)

- Reject filler text, invented people, fake domains, stub images, undated promises and unfinished labels in shipped content.
- Scan built output and inspect rendered empty, loading and failure states. Give icon-only controls accessible names.
- Use `rules/copy-writing.md` for published text and `rules/todos-are-roadmap.md` for source comments.

## Slice contract

1. Define typed requests and responses. Parse external input with Zod per `rules/zod-everywhere.md`.
2. Verify loading, empty, error and success states. Check keyboard operation, WCAG 2.2 AA and axe at six breakpoints.
3. Collect consent-aware PostHog events, server-side Sentry evidence and Workers traces for the affected operation.
4. Add unit and homepage-first journey coverage. Document public contracts and recovery behavior.
5. Start every new feature at `enabled=0`, `rollout_percent=0` and `stage='experimental'` per `rules/feature-flags.md`. Test both branches.
6. Scope tenant data on reads and writes to the authenticated organization. Verify a different synthetic tenant cannot see the result.

## File organization

### Worker (Hono)

```
src/worker/
├── index.ts              # entry — Sentry wrapper, route mounts, onError, notFound
├── db/
│   ├── schema.ts         # Drizzle source of truth
│   └── index.ts          # getDb helper
├── routes/<feature>.ts   # Hono sub-app per feature
├── lib/<feature>.ts      # business logic
├── middleware/           # auth, tenant, rate-limit
└── types.ts              # Env + Variables
```

### Frontend (React + Vite)

Use the pinned Vite build and measure the actual production bundle. Compose React 19 surfaces from `@theme.tools/ui`.

```
src/web/
├── main.tsx              # entry — router, providers
├── pages/<Page>.tsx      # one per route
├── components/
│   ├── ui/               # @theme.tools/ui composition
│   ├── <feature>/        # feature-specific components
│   └── shared/           # Header, Footer, ErrorBoundary
├── lib/                  # api client, auth context, hooks
└── styles.css            # Tailwind + design tokens
```

### Shared

```
src/shared/
├── plans.ts              # pricing tiers
├── design-styles.ts      # design tokens shared web + worker
└── pageLayout.ts         # shared layout helpers
```

### Tests

```
e2e/
├── FEATURES.md           # row-per-feature matrix (CI gate)
├── _fixtures/            # page objects
├── _helpers/             # snapshot, axe, breadcrumbs, visual
├── <feature>/
│   ├── happy-path.spec.ts
│   ├── edge-cases.spec.ts
│   ├── a11y.spec.ts
│   └── visual.spec.ts
└── _smoke/               # cross-feature smoke
```

## Build loop

Choose the next change by its value to the user. For example, if saving a form loses a draft, fix draft retention and try saving again with real input. Once the result holds, move to the next useful improvement in scope or finish.

1. **Write failing test** for the missing outcome. Confirm it fails for the expected reason.
2. **Implement** affected layers. Rehearse schema changes locally against representative fixtures before production.
3. **Try the changed flow** with the closest relevant check. Fix problems as they surface. Update affected generated files and documentation.

### Integrated delivery

Group related edits before running expensive checks. Run release steps for the integrated candidate at the required delivery boundary. Honor any earlier checks the project requires.

1. **Verify** the final tree with the repository's required typecheck, lint, unit, build and applicable browser commands.
2. **Commit + push** only that tree to `main` through approved controls. Acquire the per-app release lease before pushing.
3. **Deploy** the exact revision through one approved path. If push triggers deployment, observe that deployment.
4. **Purge** the authorized cache variants. Check purge success and the serving release identity.
5. **Prod E2E** verifies the live outcome and persistence in a synthetic tenant. Check console, CSP and six-viewport visuals.
6. **Close** the lease after verification or recovery. Follow `rules/production-delivery-closure.md` for blockers and non-deployable packages.

## Real content sourcing

- Use the approved brand voice and licensed imagery per skills 09 and 12.
- Confirm production data sources and cite reported statistics per `rules/citations.md`.
- Include testimonials only with verifiable attribution and permission.

## CLI and compute work

Use Go and Charm per `rules/terminal-styling.md`. Keep product orchestration in TypeScript on Cloudflare.
Use Rust/WASM only after the measurement and runtime-fit checks in `05-architecture-and-stack/SKILL.md`.

## When to stop adding sections

Follow `rules/website-build-doctrine.md` Phase 2. Check whether another section serves a distinct user need and stop before it dilutes the page.

## Prompt Hydration build handoff

Build only owned work traced from the stage-1 artifact and its accepted OpenSpec contract. Narrow repairs consume `focusedPlan`; material slices consume applicable `coverageMatrix` gaps and acceptance criteria. Preserve evidence IDs in task and verification receipts, and do not reopen hydration inside maintenance or worker slices. Provider routing, parallelism, integration ownership, and shared `theme.tools` extraction remain governed by `rules/evidence-gated-autonomous-orchestration.md` and `rules/theme-tools-skill-integration.md`.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use this skill's `config/theme-tools-skill-map.json` packages before local implementation; canonical reuse and contribution procedure remains in `rules/theme-tools-skill-integration.md`.

## Temporary workspace closeout

Follow the [local workspace lifecycle](../rules/parallel-multi-swarm-orchestration.md#local-workspace-lifecycle). Check both Git and Emdash counts before allocating, during long runs, and at closeout. Reuse idle capacity and retire finished work promptly after verifying integration or recovery. Keep evidence outside the checkout and preserve local edits, unpublished history, and retained-path receipts.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
