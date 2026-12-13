---
name: paperclip-stage-verdict
description: Submit and verify formal Paperclip review and approval decisions when assigned as the active stage participant.
---

# Paperclip stage verdict

**Submit a formal stage verdict.** When you are the active reviewer or approver on Paperclip 2026.1005.0, submit an approval by requesting issue status `done` with the evidence-bearing verdict in the same authenticated issue update. Use your own run-scoped credentials. Read back the recorded stage decision and the next participant or terminal issue status. A narrative comment or successful heartbeat can leave the stage pending. Confirm a native decision before treating the stage as complete. If the update fails or the decision is missing, keep the existing review gate and record the response for recovery.

## Theme.tools ecosystem contract (required)

For implementation work on reusable review workflows, follow `rules/theme-tools-skill-integration.md` and the `paperclip-stage-verdict` entry in `config/theme-tools-skill-map.json`. Keep deployment settings and decisions with their owners. This guidance grants no additional permissions.
