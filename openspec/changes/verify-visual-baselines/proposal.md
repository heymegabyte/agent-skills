# Verify visual baselines without replacing them

## Why

The guide used an undefined helper, resized after navigation, slept for readiness and let automated classification overwrite the reference. Its masks, route thresholds and route switch had no effect.

## What changes

Use named Playwright projects, visible readiness assertions and separate viewport and full-page comparisons. Keep candidate generation outside verification and validate the shipped example with negative controls.

## Impact

This high-priority change covers the guide and offline tests. Browser execution uses an isolated consumer installation and synthetic content. No hosted snapshots or application changes are required.
