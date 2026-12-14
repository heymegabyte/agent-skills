# Verify delivery evidence before release

## Why

A 200 response can come from the wrong build. The check repair guide referred to a missing Python script and an unavailable JSON field. Neither guide tested absent or stale results.

## What changes

Prioritize independent candidate verification. Require an exact check inventory and ordered migration receipts. Inspect existing PR results through documented GitHub CLI fields and isolate external links.

## Impact

Two delivery guides and one offline test suite. No changes to repository settings, deployments or hosted resources.
