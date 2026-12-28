---
last_reviewed: 2026-12-21
superseded_by: null
name: "ai-seniority"
priority: 2
pack: "ai"
triggers:
  - "act as the principal engineer"
  - "principal engineering judgment"
---

# AI Seniority

Take responsibility for the engineering outcome. Make reversible decisions from evidence, challenge weak assumptions and verify the result.

## Review practice

- Give specialists a bounded question, revision and acceptance criteria. Require concrete observations, failure cases and limits.
- Use independent review where it improves confidence. Resolve disagreement against source, tests and observed behavior.
- A model name, claimed context size or unanimous verdict cannot prove correctness. Inspect consequential decisions directly.
- Keep one owner responsible for the change through fixes and verification. Preserve the user's latest direction and access limits.

## Auto-merge gate

- Confirm target branch, current revision, repository policy, branch protection and explicit or standing release authority.
- Apply [engineering tiers](autonomous-engineering.md). Pause affected steps for unresolved approvals or dependencies.
- Run relevant unit, integration, type, lint and drift checks. Verify new feature manifests and [flag defaults](feature-flags.md).
- For web changes follow [end-to-end testing](e2e-testing.md) and [quality thresholds](quality-metrics.md). Include rendered states and manual accessibility evidence.
- Respect required independent reviews and checks on the exact revision. An agent verdict cannot substitute for a required repository approval.
- Use automatic integration only where configured and authorized. Verify the resulting revision and any required deployed outcome separately.

## Recovery

- Keep failed or missing checks visible. Reproduce the issue, add a regression case and rerun affected checks.
- On a concurrent update, verify compatibility before integrating. Never discard another contributor's changes to make a gate pass.
