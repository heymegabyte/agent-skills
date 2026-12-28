---
name: "improvement-audit"
priority: 2
pack: "core"
triggers:
  - "improvement audit"
  - "audit the dimension"
  - "30 ideas"
  - "what else"
  - "exhaust the ideas"
  - "horizons"
last_reviewed: 2026-10-08
superseded_by: null
---

# Improvement Audit

Find, rank and implement justified improvements across the user or operator outcomes in scope.

## When it fires

- Apply this review to substantial product changes, skill updates, recurring defects and explicit requests to improve a surface.
- Capture the requested outcome, current revision, baseline, constraints and authority. Distinguish actual user needs from hypotheses.
- Enumerate significant dimensions first. Review one at a time and preserve remaining scope across handoffs.

## Dimensions

- For products, consider the user journey, information architecture, accessibility, performance, reliability, conversion, search and support burden.
- For skills, consider realistic prompts, false triggers, negative controls, crosslinks, reference availability, tests and recovery.
- State what works today, the missing outcome, how to measure it and which regressions would outweigh the benefit.

## The 30-candidate protocol (per dimension)

- Explore roughly 30 distinct ideas per substantial dimension, including proven methods, current alternatives and first-principles designs.
- Capture the idea, beneficiary and evidence in one line. Stop at the honest maximum for a narrow problem. Reject filler and near-duplicates.
- Combine dependent suggestions and rescore the merged change. Record rejected ideas and the evidence needed to reconsider.

## The 10-factor evaluation rubric

Record each score from 0 to 10 with its rationale. Higher is better. Separate evidence confidence from the score.

1. User value for an actual task.
2. Competitive advantage over a verified alternative.
3. Affordability across build, operation and migration.
4. Feasibility with the current stack and skills.
5. Reusability by confirmed consumers.
6. Readiness of dependencies and decisions.
7. Fit with the architecture and ownership model.
8. Security and privacy of the resulting workflow.
9. Maintainability and recovery effort.
10. Measurable benefit against the baseline.

- Rank by mean after merging overlaps. Reject zero security or architecture fit. No score waives a safety or authorization requirement.
- When behavior depends on a category, measure the distribution and resulting behavior before building. Compare it to the default.
- In the historical bz.rocks review, one mapping put 96% of tracks into one visual group. Recheck current data before reusing that decision.

## Ship rule

- Implement every authorized, positive-value candidate meeting the evidence threshold in the same run. No percentage quota can certify completion.
- Classify each survivor as essential, competitive parity or differentiation. Address missing essential behavior first.
- Use [feature flags](feature-flags.md) for new capabilities. Verify disabled and enabled behavior without changing real customer exposure.
- Record implemented, blocked and rejected items separately. Keep the exact dependency for each blocker and continue independent work.

## OpenSpec and handoff

- Follow [change ownership](openspec-change-ownership.md). Frontier architects define requirements. Keep one owner through verification for each change.
- Use [provider policy](agent-provider-policy.md) to dispatch ready changes within approved capacity. Confirm installed runners before relying on them.
- Route shared application code to theme.tools, host setup to install.doctor and reusable guidance to agent-skills. Preserve project-specific decisions locally.
- Link OpenSpec and authorized Paperclip records. Check existing issues before writing, redact private details and verify the resulting record.

## Hard gates

- Check outcomes against the running revision and test a known failure. Record missing evidence honestly. Never infer success from test counts alone.
- Revisit regressions and remaining dimensions. After two evidence refreshes yield no new justified work, report results, limitations and the restart point.
- Respect an explicit stop immediately. Distinguish a progress question from an instruction to change scope.
