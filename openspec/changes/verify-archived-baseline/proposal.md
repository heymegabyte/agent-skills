# Verify archived baseline relationships

## Why

The original inventory schema accepts a validly shaped digest on an absent target, an installed source that contradicts the divergence counts, and a native path attributed to another provider. Existing aggregate tests cannot distinguish these substitutions.

## What Changes

- Cross-check the historical inventory against its installation receipt and original schema using local files only.
- Exercise mutations that retain valid schema shape and collection sizes.
- Keep the original archive and its unresolved dirty file count intact.

## Impact

The additional test runs without a Git checkout or provider access. Its claims stop at the internal consistency of the archived observation.
