# Runner and independent reviews

## Execution

- Consult the source catalog’s `control-plane/FLEET.md`, current machine profile and `rules/agent-provider-policy.md` before host operations.
- Keep GitHub Actions disabled by default. Reserve manual dispatch for explicitly authorized one-off runs. Recurring jobs monitor only.
- Use approved subscription clients for internal judgment and the configured OpenCode route for ready changes. Keep local CLI compute outside AI Gateway.
- Use the project’s concurrency limits, active leases and budgets. Record the actual provider and any fallback.

## Reviewer selection

1. Choose an independent reviewer suited to the task. Use a visual evaluator that accepts images for visual review.
2. Confirm the reviewer may access the evidence. Redact before any transfer. Keep restricted evidence inside its authorized environment.
3. Provide equivalent before and after states, viewport, expected interaction and acceptance criteria.
4. Request the visible defect, effect on the user and a reproducible check. A clean result is valid.
5. Reconcile disagreements against the real interaction and independent evidence. Record any unavailable review explicitly.

## Product runtime costs

- Verify model availability, supported inputs, retention settings, quota and pricing for the actual account and region before integration.
- Estimate representative input, output, image, retry and escalation costs using measured runs. Record the date and source.
- Check provider billing and gateway billing separately. Confirm the approved spending limit before any chargeable operation.
- Treat failure or exhaustion as an unavailable review. Never substitute a fabricated score or silently switch billing routes.
