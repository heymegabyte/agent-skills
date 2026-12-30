---
name: paperclip-stage-verdict
description: "Use when verifying a formal Paperclip stage verdict or recording a review or approval decision. Only the active, assigned reviewer or approver may submit the decision."
priority: 3
triggers:
  - Paperclip stage verdict
  - Paperclip review verdict
  - Paperclip review decision
  - Paperclip approval decision
---

# Paperclip stage verdict

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~500 -->

Use the [execution policy](https://docs.paperclip.ing/guides/power/execution-policy/) supported by the installed release. On Paperclip 2026.1005.0, follow these steps.

1. Confirm the active stage, your assignment as reviewer or approver and the evidence for the verdict.
2. Use your own run-scoped credentials. In a single issue update, include a decision comment with evidence and request `done` for approval or `in_progress` to request changes.
3. Read back the persisted decision and verify the next participant, return to the executor or terminal status agrees with the verdict. A comment or successful heartbeat alone cannot prove completion.
4. After a timeout, check the persisted decision for the same issue, stage and participant before considering a retry. If the outcome remains ambiguous, withhold further writes.
5. On failure or missing evidence, preserve the review gate and record the sanitized response for recovery.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

For implementation work on reusable review workflows, follow `rules/theme-tools-skill-integration.md` and the `paperclip-stage-verdict` entry in `config/theme-tools-skill-map.json`. Keep deployment settings and decisions with their owners. This guidance grants no additional permissions.

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).
