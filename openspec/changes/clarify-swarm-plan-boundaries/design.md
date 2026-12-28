## Decisions

- Apply the existing execution kernel ownership validator to canonical planning paths. Compare normalized, lowercased paths conservatively for shared macOS workspaces. Preserve original spelling in the manifest.
- Accept repository-relative literal paths and terminal recursive directory markers. Reject ambiguous wildcards, traversal and aliases. A dependency orders reuse. Wave numbers alone cannot order unrelated writers.
- Keep legacy strategy and resource field names for existing consumers. Labels describe checks. The manifest explicitly disclaims reservations, dispatch and release authority.
- Check actual [Git worktree registration](https://git-scm.com/docs/git-worktree) and [port binding](https://nodejs.org/api/net.html) at execution. Static checks cannot detect filesystem aliases or host contention.

## Verification

Test same-wave and cross-wave conflicts, ordered reuse, malformed inputs, documentation plans, application plans, CLI output and strategy parity. Run existing graph, quorum, hydration and packaging checks.

## Installed package

The installed Node loader requires explicit registration of the ownership validator and its two static worktree dependencies. Keep the loader scoped to listed modules. Verify a packed offline installation with the hydration command.
