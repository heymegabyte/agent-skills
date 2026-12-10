## Why

A local Emdash project accumulated hundreds of Git worktrees. The fixtures and artifact trees stayed registered after their changes shipped. The shared pool also resets or forces removal without verifying that a checkout's work was preserved.

## What Changes

Require periodic inventory, early retirement, and a repository worktree budget. Guard pool creation and retirement with Git-based preservation checks.

**Architect:** Codex

**Architect Role:** assigned
