## Purpose

Generate repeatable manual fleet workflows that preserve each repository’s inputs and call an immutable shared revision.

## ADDED Requirements

### Requirement: Preserve hidden workflow entries

The generator SHALL reject a caller with an unexpected index tag during initial inspection and before applying its plan.

#### Scenario: Preserve hidden local changes

- **WHEN** a workflow is marked assume-unchanged or skip-worktree
- **THEN** preview, generation and publication refuse the target without rewriting its file or clearing the flag

#### Scenario: A caller becomes sparse during publication checks

- **WHEN** the caller becomes excluded after initial inspection but before the shared revision lookup finishes
- **THEN** the generator leaves the path absent and does not push a new revision
