# Restore Brick Labor build readiness for RTK promotion

## Problem and evidence

The authorized caller rollout requires a verified production build. A clean worktree at `85b6c804` using the repository CI command `bun install --frozen-lockfile` initially failed because the Volta shim could not resolve a workspace path in a Workerd postinstall. With the existing Node 24.22.3 binary first on the process PATH, Bun migrated the tracked npm lockfile and installed 186 packages successfully. The Worker build then failed preparing generated inputs because `scripts/build-city-pages.mjs` imports `@theme.tools/billing`, which was absent from the inspected manifest, lockfile, and vendored tarballs.

## Scope and acceptance

Resolve the canonical billing package location and its two required exports. Declare and lock the approved source through Brick Labor's dependency workflow. From a clean checkout, verify the frozen dependency install, Worker and production builds, then promote the pinned RTK caller with the required deploy, purge, and edge checks. Preserve unrelated dependency versions. GitHub-hosted CI currently has a separate payment or spending-limit blocker.
