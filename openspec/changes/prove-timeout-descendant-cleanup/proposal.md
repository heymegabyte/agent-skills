# Prove cleanup of descendants during timeouts

## Why

- A parent startup marker succeeds even if its child fails to launch. Checking for a missing delayed file then passes without testing descendant cleanup.

## What Changes

- Require proof of a running child and bounded release of a child-owned lock for command and server deadlines.
- Verify negative controls for absent and surviving children. Preserve runtime behavior and private session checks.

## Impact

- High priority for the POSIX evidence tests. No new runtime packages or deployment.
