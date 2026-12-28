**Architect Role:** assigned

## Context

The local adapter supplies the scheduler's `safeWorktreeRoots` and the parent directory for Git worktree creation. The approved Bun check combines real Git worktree creation after symlink retargeting with inspection of those two uses in source.

## Goals / Non-Goals

Confine the change to `bin/local-pipeline-adapters.ts`. Validate before any provider construction or checkout mutation and preserve valid symlink configurations. Verification uses only the host-approved Bun root check. Site deployment is outside scope.

## Decisions

Resolve the configured path once during adapter initialization and check that the resolved path is a directory. Include the configured path in each invalid-root diagnostic and distinguish a missing root from a regular-file target. Use one binding for the validated canonical directory at both call sites. Keep temporary acceptance paths and run status outside production files. The supplied evidence describes the approved check but omits its command and source. Use the host-supplied check for acceptance.
