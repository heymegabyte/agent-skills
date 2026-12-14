# Verify the archived task 10.3 evaluation

## Why

The archived schema accepts duplicate scenarios, mismatched observation states and reviewer claims unsupported by the receipt. The blocker file changed after this evaluation, so the latest file cannot stand in for its historical bytes.

## What Changes

- Check the two scenarios against their original evidence classes, states and references.
- Reconcile source digests, review time and unresolved publication with the historical records.
- Preserve archived files and report the unresolved schema digest separately.

## Impact

This adds an offline repository test. It requires no external registry, provider, Git checkout or running client.
