# Verify the selected fleet checkout

## Why

Git can discover a parent checkout, resolve a shorthand revision to a same-named tag or inherit a caller's worktree. A successful probe can therefore describe the wrong source. Hidden untracked files and broken installation links also invalidate the receipt.

## What Changes

- Resolve the selected checkout root and the exact local tracking reference before reporting a match.
- Isolate repository-specific Git context and make untracked and submodule checks explicit.
- Reject ambiguous source options and distinguish inaccessible links from absent entries.
- Verify these behaviors with local disposable repositories.

## Impact

Only local selection and Git invocation change. No network refresh occurs. The receipt compares the selected revision with the locally recorded remote-tracking branch.
