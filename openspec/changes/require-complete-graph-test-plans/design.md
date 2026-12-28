## Decisions

Check the worktree revision before resolving paths. Validate input names and resolved targets, then deduplicate only after the full list passes. Any unusable entry invalidates targeted selection. Preserve targeted failures and private log handling.

## Limits

A valid file can still change after selection. The caller owns the workspace and package scripts. The plan cannot establish that the index includes every relevant test.
