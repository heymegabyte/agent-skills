## Why

Runner registration pushes manual callers without separate rollout authorization. The generator
includes disabled projects, overwrites work and can push unrelated commits. The roster still
advertises an obsolete cron. This is high priority because callers select privileged workers.

## What Changes

- Separate publication from registration and remove the unused schedule.
- Check enabled project identities, paths and publication state before changing any caller.
- Reduce caller permissions, quote SHA strings and verify committed and remote results.

## Impact

Applies to the local fleet tools and roster. Depends on Git and authenticated GitHub CLI for
publication. Use local fixture repositories for verification. No project rollout is requested.
