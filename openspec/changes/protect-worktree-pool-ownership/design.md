## Ownership

Record a unique identifier in the per-worktree Git directory and the local pool state. Verify both, the expected branch, the exact registered path and the shared repository before reuse or removal. Use [Git porcelain with NUL termination](https://git-scm.com/docs/git-worktree) to preserve unusual paths.

## Compatibility and recovery

- Keep the shell entry point and existing Python dependency. One process owns state transitions under the pool lock and shares the repository capacity lock with TypeScript allocators.
- Preserve legacy entries lacking ownership evidence. Inspect them with Git and confirm the owner, integration and local files before manual retirement. Remove only the corresponding stale record after review.
- If an allocation is interrupted, retain unrecognized paths for inspection. Never adopt a directory by name. Never force removal.
- The pool assumes trusted local Git configuration and cooperative clients. Git locks and markers cannot prevent an outside writer from racing a check or forging local metadata. Release remains a caller assertion that work has stopped.

## Verification

Exercise replacement at the same path and branch, user changes hidden by index flags, locks, invalid state, legacy records and normal release. Verify the worktree budget across linked invocations. All destructive cases use temporary repositories.
