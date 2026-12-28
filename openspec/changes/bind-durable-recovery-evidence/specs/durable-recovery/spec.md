## Purpose

Resume the correct unfinished work from verified checkpoints and publish only the tested revision to the intended branch.

## ADDED Requirements

### Requirement: Revalidate planned delivery

A push SHALL name the tested commit and only the specified branch. It SHALL reject altered
arguments, dirty or moved worktrees and observed remote drift before publication.

#### Scenario: Checkout changes after planning

- **WHEN** a different commit becomes HEAD before execution
- **THEN** the remote stays unchanged and the caller receives a blocker

### Requirement: Preserve recovery identity

Controlled recovery SHALL reject duplicate or conflicting dispatch IDs, malformed Git
observations and unrecognized scenario bindings.

#### Scenario: Completed work appears as ready

- **WHEN** a completed ID also appears in the unfinished queue
- **THEN** the helper rejects the partition before returning a launch list

### Requirement: Validate checkpoint evidence

Resume SHALL preserve the coordinator's ownership decision. An empty receipt placeholder
SHALL fail validation before advancing the research phase.

#### Scenario: Competing ready briefs

- **WHEN** the same task has two ready briefs
- **THEN** resume fails before dispatch and preserves the checkpoint
