## Purpose

Limit generated instruction publication to the reviewed snapshot and target branch.

## ADDED Requirements

### Requirement: Verify generated commit contents and destination

The helper SHALL publish only a direct child of the validated source with the captured staged tree and SHALL disable automatic tag following.

#### Scenario: Hook adds content

- **WHEN** a commit hook modifies the staged snapshot
- **THEN** the helper fails before pushing and the remote retains its original revision

#### Scenario: Tag following enabled

- **WHEN** an annotated local tag is reachable from the generated commit and Git enables automatic tag following
- **THEN** the branch receives the checked commit and the tag remains local
