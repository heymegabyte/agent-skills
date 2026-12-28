## Why

Inherited Git settings redirected context capture from a requested checkout to a different repository. A test plan could consequently pass against the wrong commit.

## What Changes

- Bind worktree capture, graph CLI calls and test selection to the requested checkout.
- Reject missing checkout coordinates before invoking Git or the graph CLI.

## Impact

Only context probe children lose Git environment overrides. The parent and user test commands retain their environment.
