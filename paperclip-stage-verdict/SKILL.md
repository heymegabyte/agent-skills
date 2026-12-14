---
name: paperclip-stage-verdict
description: Submit and verify formal Paperclip review and approval decisions when assigned as the active stage participant.
priority: 3
triggers:
  - Paperclip stage verdict
  - Paperclip review verdict
  - Paperclip review decision
  - Paperclip approval decision
---

# Paperclip stage verdict

Use the [execution policy](https://docs.paperclip.ing/guides/power/execution-policy/) supported by the installed release. On Paperclip 2026.1005.0, follow these steps.

1. Confirm the active stage, your assignment as reviewer or approver and the evidence for the verdict.
2. Use your own run-scoped credentials. In a single issue update, include a decision comment with evidence and request `done` for approval or `in_progress` to request changes.
3. Read back the persisted decision and verify the next participant, return to the executor or terminal status agrees with the verdict. A comment or successful heartbeat alone cannot prove completion.
4. On failure or missing evidence, preserve the review gate and record the sanitized response for recovery.

## Theme.tools ecosystem contract (required)

For implementation work on reusable review workflows, follow `rules/theme-tools-skill-integration.md` and the `paperclip-stage-verdict` entry in `config/theme-tools-skill-map.json`. Keep deployment settings and decisions with their owners. This guidance grants no additional permissions.
