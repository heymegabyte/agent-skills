# Check platform inventory against tracked sources

## Why

A local-only file or directory can satisfy the current existence check. A stale platform heading can contradict the README badge. Some labels also imply automatic client discovery without evidence.

## What Changes

- Require unique canonical paths, meaningful tool labels, stable IDs and tracked content of the declared kind.
- Check the README heading and clarify client conventions.
- Test real Git index and working tree differences.

## Impact

The platform IDs and adapter paths stay stable. Gate 14 rejects unsupported inventory claims before release.
