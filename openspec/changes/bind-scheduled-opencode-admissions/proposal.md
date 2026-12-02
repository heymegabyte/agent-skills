## Why

The isolated strict OpenCode worker completed a live three-tool turn on OMEN. The repository scheduler still rejects OpenCode graph plans, and an admission record does not identify which configured model may consume it.

## What Changes

- Permit scheduled OpenCode only with an explicit strict graph model in the plan.
- Bind that model to the coordinator-owned admission and verify it before consumption and publication.
- Preserve legacy Codex plans and exercise the existing bundle verification flow with an OpenCode plan.

## Impact

Required for gateway-scheduled OpenCode rollout. Depends on the isolated worker and scoped relay. A live gateway canary remains a rollout step.
