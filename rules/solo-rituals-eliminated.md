---
last_reviewed: 2026-12-21
superseded_by: null
name: "solo-rituals-eliminated"
priority: 2
pack: "core"
triggers:
  - "remove solo workflow overhead"
  - "simplify the solo development workflow"
---

# Solo Rituals Eliminated

Replace routine meetings with concise records of decisions, risks and verified outcomes.

## Keep the evidence

Track repetitive manual work and its cost. Automate recurring steps when the savings justify maintenance and verify the measured reduction.

- Replace grooming meetings with a scoped outcome, one owner, dependencies and acceptance in OpenSpec.
- Preserve incident reviews for meaningful impact or repeat risks. Record contributing conditions, recovery, follow-up owner and verification.
- Replace design meetings with rendered comparisons, keyboard and assistive checks, and visual QA at 9/10 or higher.
- For experiments, specify a hypothesis, target population, guardrails and decision rule before exposure. Report inconclusive results honestly.
- Skip ceremonial demos. Obtain explicit authorization before sending updates externally. Verify releases against the deployed version.
- Keep commits concise and describe risk, tests and recovery for material changes. Preserve required reviews.
- Changing a prototype to public requires authorization covering visibility and contents. Check history, licenses and sensitive data first.

## What survives (actual safety gates)

- Follow [end-to-end testing](e2e-testing.md) across six breakpoints. Require zero axe violations alongside manual accessibility review.
- Require Lighthouse performance ≥90 and accessibility, SEO and best practices ≥95 each. Record the tested URL and build.
- **`drift-detection`** — architecture coherence non-negotiable, fixed in-turn.
- **`feature-flags`** — dark-launch defaults (`enabled=0, rollout=0, stage='experimental'`) survive every "ship fast" reflex.
- **`secret-provisioning` + `secret-auto-provisioning`** — secrets discipline unchanged.
- **`ai-permanence` + `contract-first-ai` + `zod-everywhere`** — boundary validation discipline unchanged.
