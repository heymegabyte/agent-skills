## Decisions

[Git hook documentation](https://git-scm.com/docs/githooks) describes how exported repository settings interfere with other checkouts. Filter them in child processes and compare canonical roots before accepting a target. Use the same environment for the worktree budget and allocation.

Keep network restrictions and noninteractive behavior for these local operations. Use Git's common directory to distinguish linked workers from other repositories even when they share commit IDs.

## Limits

This protects against inherited coordinates and accidental parent discovery. It does not lock the filesystem against simultaneous directory replacement or sandbox repository configuration.
