---
description: "Review integration, assignment, risk and release evidence for a specific change."
argument-hint: "[scope, optional]"
disable-model-invocation: true
---

# Final review

Use `$ARGUMENTS` or the current change scope. Pin the revision, applicable acceptance criteria and evidence. Follow [agent selection](../rules/agent-selection.md) and [the review policy](../rules/evidence-gated-autonomous-orchestration.md). Check that the required roles are available before requesting independent reviews.

## Parallel review

- Integration checks compatibility, migrations, caller behavior and orphaned work.
- Assignment review completes [the Agent Diversity Review table](agent-diversity-review.md) from actual assignments. Include the filled table in the result.
- Risk review checks permissions, irreversible actions, billing, identity, privacy and recovery.
- Release review verifies the authorized target, build, deployed revision, production journeys, accessibility and performance where applicable.

## Verdict

Report pass, fail, missing evidence or inapplicable with reasons per review. Record reviewer identity, independence and evidence. Never assign a verdict to a reviewer who did not respond.

Send defects to the owning implementer. Retest the correction and integrated revision. Keep required missing reviews open. Approval to review grants no additional release authority.
