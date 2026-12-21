## Purpose

Let resumed workers verify the repository, worktree, policy and freshness of context evidence before retrieving complete results.

## ADDED Requirements

### Requirement: Portable context evidence

The fleet SHALL implement this capability with observable evidence. Extend existing typed handoff and evidence records with an expiring manifest tied to repository and worktree identity.

#### Scenario: A resumed worker verifies provenance

- **WHEN** a checkpoint refers to another worktree, stale policy, expired evidence or a truncated result
- **THEN** the worker validates the current scope, rejects stale evidence and retrieves necessary complete evidence by reference
