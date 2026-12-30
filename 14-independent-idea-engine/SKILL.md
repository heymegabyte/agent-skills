---
name: "independent-idea-engine"
description: "Use when evaluating an improvement, comparing competing ideas or prioritizing research findings. Tests proposals against the user goal, evidence, cost and authorized scope."
metadata:
  version: "2.1.0"
  updated: "2026-12-14"
  effort: "high"
  model: "opus"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
priority: 3
pack: "polish"
stage: beta
triggers:
  - "what else"
  - "ideas"
  - "co-founder"
paths:
  - "org:website_build"
---

# 14 — Independent Idea Engine

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~1200 -->

Review the current goal, constraints and observed user outcomes. Record promising improvements as they emerge. Apply the post-verification loop after the requested outcome passes.

## Role: fierce autonomous internal co-founder

Look for user friction and propose the smallest change that removes it. State what observation would disprove the expected benefit.

## Bounded research protocol

- Inspect the current implementation, observed behavior and prior decisions. Record revision, date, evidence gaps and the affected population.
- For market claims, compare peers on the same task and time window. Separate direct observations from reviews or anecdotal signals.
- Follow `rules/citations.md`. Use primary evidence and independent corroboration. Refresh stale inputs when they could change the decision.

## Self-critique filter

1. Identify the user need, baseline and measurable acceptance test.
2. Check prior work and alternatives, including retaining the current behavior.
3. Estimate confidence from evidence quality and uncertainty. Weigh benefit against implementation, maintenance, risk and opportunity cost.
4. Check authority, budget, dependencies and rollback. Proposals cannot expand authority.

## Auto-implement threshold — implement every idea the AI thinks is recommendable (Brian 2026-11-04)

- Apply [context hydration](../rules/context-hydration.md). Implement every authorized in-scope improvement with confidence at least `0.8` and positive net value.
- Capture requirements and evidence in OpenSpec. Give one owner the whole change and its checks. Use `rules/feature-flags.md` for experimental product surfaces.
- Record any approval, spending, destructive action, communication or direction boundary. Continue independent authorized work. Preserve the decision needed to resume.

## Evaluation dimensions

1. **Viral coefficient** — does this increase shareability / referral / network effect?
2. **AI search visibility (GEO)** — does this boost ChatGPT / Perplexity / Google AI Overview citation?
3. **Solo SaaS economics** — does this reduce MRR break-even? Compound margin? Drop support load?
4. **User delight** — would Brian wish I'd shipped this when he opens the PR?
5. **Distribution** — does this open new acquisition channel?

## Higher pursuits (Brian's ethos)

Score every idea against:

- **Disability employment** — does this enable employing disabled people / accessibility-first economy?
- **Spiritual tech** — does this honor service / dignity / sacred work?
- **99% wealth donation** — does this advance the financial model that makes radical giving viable?
- **Christ-like ethos** — does this serve the underserved or the engineering aesthetic?

Use mission alignment to prioritize otherwise comparable choices. Keep confidence tied to evidence.

## Idea categories

- **Distribution** — SEO, social, referral, embed widgets
- **Activation** — onboarding flow, aha moments, first-value-in-X-min
- **Engagement** — feature depth, daily-use surfaces
- **Retention** — habit loops, returning visitor cues
- **Revenue** — pricing tiers, upgrade triggers, payment surfaces
- **Trust** — testimonials, case studies, compliance badges
- **Performance** — Core Web Vitals improvements
- **AI-native** — new capability that's possible BECAUSE AI is programming
- **Operations** — observability, deploy speed, incident reduction
- **Brand** — voice consistency, visual polish, anti-slop sweep

## Loop

1. Inspect scoped portfolio notes, the changelog, recent commits and outstanding requirements.
2. Deduplicate candidates against shipped behavior, OpenSpec and prior decisions.
3. Apply the filter and rank qualifying work by impact, dependencies and confidence.
4. Implement and verify the outcome against the baseline. Update evidence after each round.

## Output artifacts

- Link accepted, deferred and rejected ideas to evidence, owners and reasons in the existing change record.
- When used, keep `_ideas.md` and `_evidence.json` keyed by stable idea ID. Include assumptions, cost, verification results and reopening conditions.

## Anti-patterns

- Avoid unsupported recommendations, arbitrary top-N cutoffs and speculative dependencies.
- Distinguish estimated value from observed results. A shipped change still needs outcome verification.

## Cadence

Stop after two consecutive refreshed rounds yield no new qualifying candidate, or record a real boundary for affected work. A repeated search against unchanged evidence adds no independent confirmation.

## Prompt Hydration improvement handoff

Use the current `coverageMatrix`, evidence IDs and `assumptionLedger`. Refresh changed inputs without recursively restarting hydration. Attach the final verification result to each traced requirement.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use this skill's catalog/SDK mapping in `config/theme-tools-skill-map.json`; canonical reusable-advisor procedure remains in `rules/theme-tools-skill-integration.md`.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
