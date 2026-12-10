# repository-worktree-lifecycle Specification

## Purpose

Bound linked worktrees for local repository execution and preserve verified changes during workspace retirement.

## Requirements

### Requirement: Local workspace allocation respects the repository budget

Agents SHALL inventory repository worktrees before allocating capacity, periodically while orchestration is active, and at closeout. The local pool, development allocator, and reconciliation allocator SHALL refuse to create worktrees beyond its repository budget.

#### Scenario: An idle checkout can be reclaimed

- **WHEN** local work is complete and its checkout is inactive
- **THEN** the agent verifies integration or a durable recovery disposition and retires the checkout through its owning interface

#### Scenario: An agent pool has a protected checkout

- **WHEN** cleanup encounters an active, dirty, or unpublished checkout
- **THEN** it preserves the checkout and its metadata
