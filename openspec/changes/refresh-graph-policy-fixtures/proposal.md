# Keep graph checkpoint fixtures aligned with the repository policy

## Why

The graph adapter test on 0950da26e fails at its first valid binding. Its checkpoint uses 1.5.0 while the canonical policy is 1.6.0. The pinned live canary supplies the same stale value to checkpoint preparation. This P1 test repair restores meaningful binding checks after a policy update.

## What Changes

Read the canonical version from config/instruction-targets.json when creating both valid fixtures. Include a deliberately mismatched checkpoint and require rejection on policy grounds. Keep the production policy comparison and live canary prerequisites unchanged.

## Impact

Only two tests and this OpenSpec change are in scope. Verify the failure, current and mismatched bindings, the graph test suites and canary availability. No live deployment or profile changes.
