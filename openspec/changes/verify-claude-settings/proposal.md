# Correct the Claude catalog defaults

## Why

The status line mislabels detached checkouts and directories with spaces. Fixed catalog totals and unconfigured hook claims make the display misleading. Git truncation hides matches after 100 paths.

## What Changes

- Display the active workspace, Git branch or detached identifier, recent commits and unstaged changes.
- Restore built-in path suggestions and replace unsupported tips with verifiable shortcuts.
- Exercise the tracked sample in temporary repositories.

## Impact

Only the catalog example and its tests change. Existing client installations and permissions stay intact.
