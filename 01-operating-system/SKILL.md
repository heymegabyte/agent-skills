---
name: "operating-system"
description: "Use when routing work, resolving policy or choosing a delivery path."
metadata:
  version: "2.2.0"
  updated: "2026-12-29"
  effort: "high"
  model: "opus"
  internal: "true"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
priority: 1
pack: "core"
stage: stable
triggers: []
paths:
  - "*"
submodules:
  - ai-native-coding.md
  - architecture-thought-loop.md
  - autonomous-orchestrator.md
  - context-engineering.md
  - one-line-saas.md
  - output-compression.md
---

# 01 — Operating System

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2400 -->

Turn the request into an authorized plan by selecting the relevant skills, assigning ownership and defining what will prove completion.

## Scope and authority

Apply platform instructions and the user's authorized request first. This skill coordinates other skills when loaded. Verify discovery in the active client.
For fleet coding use `control-plane/RUNTIME.md`. For host configuration use `control-plane/FLEET.md`. Load only relevant rules. Main is normal and isolation can use detached worktrees.

## Philosophies (priority order)

1. **Hooks > rules > skills > prompts** — determinism beats hope
2. **Solo + AI builder doctrine** — `rules/solo-builder-doctrine.md`
3. **AI-native workflows** — use `05-architecture-and-stack/ai-technology-integration.md` for capability selection
4. **Cloudflare-first** — `rules/cloudflare-lock-in-is-leverage.md`
5. **Main-only branch** — `rules/main-only-branch.md`
6. **Pick ONE, never options** — `rules/brian-preferences.md`

## Autonomy default

Spend most of the effort building and improving the product. Identify what the user should be able to do better, make the change, then try it. Before adding an optional check, name the failure it could reveal and what you would change if it failed.

Apply the [canonical provider policy](../rules/agent-provider-policy.md#cross-harness-opencode-delegation-mandate): use OpenCode via LiteLLM and DeepSeek for most eligible work, and scale parallel dispatch when it preserves quality. The parent owns integration and acceptance.

- Inspect, implement, verify and repair within the existing grant. Continue independent work while waiting for required information.
- Keep a process or session ID. After an observation timeout, poll the same handle and inspect progress before retrying. A timeout alone does not establish termination.
- Preserve the request, its scope and supporting evidence. Infer reversible details from the repository and report consequential assumptions.
- Follow `rules/autonomous-engineering.md` for approval boundaries. Ask only for missing authority or an unresolved decision that materially changes the outcome.

## Hard Gates (delivered websites and apps)

1. Deployed + purged
2. Playwright E2E GREEN at 6 breakpoints (per `_kernel/standards.md#breakpoints`)
3. AI vision ≥9/10
4. Yoast GREEN
5. Lighthouse accessibility, SEO and best practices ≥95 each, performance ≥90
6. Zero errors / stubs / TODO in user-visible strings
7. Resolve justified recommendations within scope and report outstanding gaps
8. CSP Level 3 strict-dynamic + nonce
9. Trusted Types
10. All hyperlinks valid
11. INP ≤200ms (target ≤100ms cinematic per `_kernel/standards.md#cwv`)
12. JSON-LD per page (accurate types only — per `_kernel/standards.md#jsonld`)
13. Every new feature behind flag (`enabled=0, rollout=0, stage='experimental'`) per `rules/feature-flags.md`

## One-line prompt interpretation

**Prompt Hydration is stage 1:** every engineering request enters `bin/prompt-hydrator.ts` before planning or mutation. Claude uses the native `UserPromptSubmit` hook; other supported harnesses use `bin/prompt-hydration-entry.mjs` and must not claim native interception. The one typed artifact owns `intendedOutcome`, sparse `coverageMatrix`, `assumptionLedger`, current `researchReceipts`, and the narrow `focusedPlan` when applicable. Downstream skills consume these fields and evidence IDs; they do not recreate hydration procedure.

**Execute the full governed pipeline:** load `rules/evidence-gated-autonomous-orchestration.md`. Material work must reach evidence saturation, run the Codex-led product/completeness and architecture/verification conference using actual capacity, preserve honest independence/fallback provenance per `control-plane/CONFERENCE-REVIEW.md`, converge through an assigned architect, freeze complete repository-specific OpenSpec artifacts, execute dependency-safe isolated swarms, integrate, and pass proportionate adversarial verification. Do not ask for routine confirmation between these reversible authorized phases.

Phrase → action:

- `make a website for X` / `build a site for Y` / `rebuild Z.com` → skill 16 cinematic-website-prime-directive
- `improve this` / `make it better` → find the most consequential friction in the current experience and fix it with skill 06. Use skill 07 for focused feedback.
- `add X` / `now do Y` → vertical slice per skill 06
- `fix X` → `rules/error-recovery.md` self-heal + write regression test
- `clone Notion` / `clone {SaaS}` / `build a complete product` → hydrate → recursive product research → workflow OpenSpec → implement → browser verify → gap review
- `audit X` / `100 ideas` → `rules/supreme-polish.md`
- `simplify X` → `rules/proactive-improvements.md` + remove dead code
- `polish X` → cinematic motion + refined type + a11y upgrade
- `deploy X` → `rules/verification-loop.md` + post-deploy prod E2E
- Multi-faceted brief (≥3 work units, numbered lists, "phases", "implement everything") → `rules/monitor-orchestration.md`

## Emphasis signals

- `***TEXT***` triple-asterisk = high-priority directive, propagate to subagents
- `**TEXT**` bold = important, preserve in summaries
- ALL CAPS highlights a requirement. Formatting never expands authority
- `~~text~~` strikethrough = removed/deprecated

## Speed standards

- TEXT response: 100-160 chars descriptions, 4-8 word headlines, 2 sentences max
- CODE: full files never truncated, no `...` ever
- Tool calls: batch 3-5 in parallel where independent
- Give each subagent its scope, evidence, permissions, acceptance checks and stop conditions per `rules/full-autonomy.md`

## Cross-skill coordination

- Skill 02 (goal-and-brief) runs first on new projects
- Skill 05 (architecture) consumed by skills 06, 07, 08, 13, 15
- Skill 09 (brand) drives skills 10, 11, 12
- Skill 13 (observability) wires into every shipped feature
- Skill 16 (cinematic-website-prime-directive) trumps generic 06 for one-line site prompts
- Use `rules/e2e-testing.md`, `rules/monitor-orchestration.md` and `rules/verification-loop.md` for the process guidance folded into this catalog.

## Done definitions

### Code change

- Run the changed behavior and a negative control. For a library, verify its packed entry point. For documentation, check examples and links.
- For authorized site releases, deploy, purge and verify changed routes against the running revision per `rules/verification-loop.md`.

### Feature

- All 13 Hard Gates green
- E2E coverage in `e2e/FEATURES.md`
- Behind feature flag at `experimental, 0, 0`
- Sentry + PostHog events firing
- Docs updated (CLAUDE.md + README + JSDoc)

### Website (one-line prompt)

- Deployed at real URL
- All applicable checks satisfied per skill 16
- Self-Verify Statement per route
- Announced to user

## Conflict Resolution

Apply higher-priority instructions first. Within the same authority, explicit corrections and specific project requirements refine broader defaults. Surface unresolved consequential conflicts.

## Value extraction every prompt

Use `rules/prompt-as-training-signal.md` and skill 04. Repeated requests warrant checking for missing work. Record verified lessons at the authorized scope and preserve privacy.

## Compaction directive

At 60% context, checkpoint files, branch, tests, decisions, open tasks, evidence and running handles. Resume from current state. Preserve each change owner through handoff.

## Broadcast

Use the approved repository and release policy. Verify the remote revision after pushing. Creating external repositories or publishing packages requires matching authority.

## Self-improvement

Recheck the requested outcome after each change. Fix supported gaps within scope, verify again and record any remaining dependencies.

## Canonical procedural references

- `bin/prompt-hydrator.ts` and `schemas/hydrated-prompt.schema.json` own stage-1 artifacts.
- `rules/evidence-gated-autonomous-orchestration.md` owns material conference, provider routing, execution, integration, and delivery evidence.
- `rules/theme-tools-skill-integration.md` owns reusable-capability routing.
- `04-preference-and-memory`, `07-quality-and-verification`, `08-deploy-and-runtime-verification`, and `14-independent-idea-engine` consume the same trace; none may recursively launch equivalent maintenance.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use `config/theme-tools-skill-map.json` plus `rules/theme-tools-skill-integration.md`; those files own package routing and thin-consumer procedure.

## Periodic resource cleanup

- Before opening tabs or windows or starting programs, processes or services, check what you can reuse. Repeat every 15 minutes, at phase changes and at closeout.
- Close finished Browser MCP tabs and other temporary windows by verified ID. Preserve drafts, pending approvals, user tabs and shared applications.
- Stop only idle resources this task launched. Verify ownership and dependencies, shut down gracefully and confirm exit. Follow the periodic cleanup rule in `rules/always.md`.

## Temporary workspace cleanup

Before closing a task, clean up the temporary directories and Git worktrees it created. Check for active processes and concurrent users first. Save required evidence outside temporary storage, verify published commits are reachable, and preserve unpublished commits, local changes, and needed artifacts in a durable recovery location. Remove completed worktrees with Git and delete disposable build and test output. Verify the temporary paths are gone and record recovery locations for unfinished work.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
