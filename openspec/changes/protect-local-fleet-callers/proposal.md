## Why

Git can hide edits to a workflow when a developer marks the file assume-unchanged or a sparse checkout skips it. Relying on status alone risks overwriting work or reporting a successful rollout for an absent file.

## What changes

Check the caller’s index state during preflight and again before applying each plan. Preserve the file, index flags and remote state on refusal. Keep the existing manual trigger and immutable shared revision.
