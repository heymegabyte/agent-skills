---
last_reviewed: 2026-06-29
superseded_by: null
name: "working-backwards"
priority: 2
pack: "core"
triggers:
  - "press release"
  - "working backwards"
  - "user-visible feature"
  - "new route"
  - "new dashboard"
  - "new command"
  - "new surface"
  - "before coding"
  - "feature scoping"
  - "before implementation"
---

# Working Backwards (Amazon-Style Press Release First)

Write the user-outcome description first. Code second.

## When to Write One

- Cover a new user-visible route, widget, command, modal, integration or external API behavior. Include changes that affect customer expectations.
- For internal work with no user-facing effect, record the engineering decision and verification plan in the owning change.
- Describe who experiences the problem, the existing workaround and the smallest observable improvement. Identify evidence and assumptions.

## The 1-Page Press Release Template

- Use [the internal template](../reference/working-backwards.md). Keep it to one page. Move detailed tradeoffs and open questions to the decision record.
- Include headline, audience, summary, problem, solution, evidence and first action. Mark hypothetical outcomes and future capabilities explicitly.
- Define a measurable acceptance scenario before coding. Ask how an independent observer could tell the outcome was achieved.

- Never fabricate quotations, endorsements or usage. Use attributed statements only with verified wording and publication permission.
- Preserve the difference between an internal planning document and an authorized public release.

## Where It Lives

- Store the brief in `docs/decisions/PR-{slug}.md` alongside related ADRs. Use the feature flag key when available.
- Link the owning OpenSpec change, supporting research and planned verification. Keep sensitive evidence in approved restricted storage.

## Anti-Pattern: Post-Hoc Justification

- Preserve the original problem and decision history. Label a retrospective honestly and revisit assumptions when validation contradicts the plan.
- Before updating the [customer changelog](customer-facing-changelog.md), verify deployed behavior and actual availability. Remove promises and internal examples.
- Review [one-way decisions](one-way-two-way-doors.md) before irreversible commitments.
