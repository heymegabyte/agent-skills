## Purpose

Grant ownership only after publishing the requested task lock without changing unrelated work.

## ADDED Requirements

### Requirement: Isolate the task claim

The helper SHALL recognize existing lock files independently of history messages, preserve caller changes and commit only the selected claim.

#### Scenario: Work in progress

- **WHEN** another path is staged or modified
- **THEN** the remote commit contains only the claim and the local work remains intact

#### Scenario: Existing claim

- **WHEN** a claim is present in the tree, index or local filesystem
- **THEN** the helper refuses to overwrite it

### Requirement: Verify ownership before reporting success

The helper SHALL publish the exact claim commit to the configured upstream and verify the resulting branch before returning its lock path.

#### Scenario: Publication fails

- **WHEN** commit or push fails
- **THEN** the helper reports failure without resetting caller history or printing a successful path

#### Scenario: Concurrent agents

- **WHEN** two independent agents try to claim the same task
- **THEN** only one can receive the verified success result
