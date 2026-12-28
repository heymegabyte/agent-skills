# Keep the approved local worker directory stable

## Why

- The local scheduler stores a canonical pathname. Both allocation and containment resolve it again, so replacing that directory can silently redirect a later worker.

## What Changes

- Capture directory identity at adapter creation. Recheck before allocation and each scheduler containment check.
- Preserve configured aliases and existing failure diagnostics. Reject blank configuration and directory replacements.

## Impact

- High priority for host isolation. Scope is local adapter wiring and integration tests. The host still owns directory permissions and lifecycle.
- Git validation and capacity checks happen between adapter dispatch and directory creation. Move the last check under the capacity lock.
- The evidence reader already ignores local Git replacements. Apply the same policy when selecting and checking out the frozen commit.
