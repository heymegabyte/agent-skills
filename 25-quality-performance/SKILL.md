---
name: "quality-performance"
description: "Use when setting performance budgets, testing accessibility or deciding whether to ship. Distinguishes Core Web Vitals, WCAG 2.2 AA, automated checks and browser evidence."
triggers:
  - "performance"
  - "accessibility"
  - "a11y"
  - "performance test"
  - "quality"
priority: 2
pack: "testing"
stage: stable
---

# Quality & Performance — every app must clear these bars

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~900 -->

Use field metrics, accessibility checks and repeatable browser journeys to decide whether a specific release meets its quality targets.

## Core Web Vitals (per route)

- Project budgets are LCP ≤2.0s, CLS ≤0.05 and INP target ≤100ms, ceiling ≤200ms. Enforce per-route asset limits.
- Compare the 75th percentile of visits separately by mobile and desktop. Report the observation window and sample size. Mark missing field data unverified.
- Run Lighthouse independently of GitHub Actions. Require Performance ≥90, Accessibility ≥95, Best Practices ≥95 and SEO ≥95. Keep lab scores separate from field results.

## Accessibility (WCAG 2.2 AA)

- Require zero axe violations at 375, 390, 768, 1024, 1280 and 1920 CSS pixels. Review incomplete results manually.
- Check keyboard access, visible focus, contrast, target size, assistive technology and reduced motion across complete processes.
- Follow the [accessibility gate](../07-quality-and-verification/accessibility-gate.md) for manual verification.

## Testing (TDD-first, real flows)

- Watch the failing scenario before implementation. Add a regression for each defect and journey coverage for each feature.
- Use isolated fixtures for deterministic tests. Shard independent cases across six viewports and three engines. Check all shard reports.
- Exercise production from `/` via visible controls and keyboard using approved synthetic tenants. Use Cloudflare Browser Run or Browserbase when configured.
- Verify the serving release and durable result after reload. Confirm a negative control detects the wrong outcome. Keep customer data and billing untouched.

## Build-fail gates (any one = fail)

- Fail unexpected console, CSP and network errors, broken links and axe violations. Assert expected error statuses in isolated negative cases.
- Require AI visual QA ≥9/10 for every required route and viewport. Sample only additional exploratory states.

## Mocked ≠ green

Fixtures prove local behavior. Require live browser evidence for release claims. Skipped outcomes stay unverified.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Include applicable performance budgets and responsive browser coverage in each change contract. The implementation owner runs those checks.
- **Whole-change dispatch** Assign each change one owner through verification under `rules/openspec-change-ownership.md`.
- **Architecture and verification** Follow `rules/evidence-gated-autonomous-orchestration.md` for material decisions and independent review.
- **Reuse review** Capture reusable app, host and agent work in OpenSpec under `control-plane/RUNTIME.md`.
- **Concurrent End-of-Prompt Delivery Closure** Reconcile documentation, upstream contributions and generated outputs. Revalidate the exact final tree. Follow `rules/production-delivery-closure.md` for authorization, publication, recovery and live evidence.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use `rules/theme-tools-skill-integration.md` and `config/theme-tools-skill-map.json` to select public packages and verify the released consumer.

- **DeepSeek-first parallel dispatch** Route suitable independent changes to OpenCode with DeepSeek through LiteLLM within approved capacity. Record exceptions per `rules/agent-provider-policy.md`.
