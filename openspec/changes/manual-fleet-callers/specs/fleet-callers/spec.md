## Purpose

Generate repeatable manual fleet workflows that preserve each repository’s inputs and call an immutable shared revision.

## ADDED Requirements

### Requirement: Manual fleet entry point

The generator SHALL emit workflow_dispatch as the sole project trigger and preserve both manual inputs and the immutable shared workflow_call contract.

#### Scenario: Regenerating a scheduled caller

- **WHEN** the generator processes a scheduled caller alongside a new checkout
- **THEN** both callers accept only manual dispatch, pass their own repository and the same pinned shared revision, and remain unchanged on replay

#### Scenario: Reject a mutable revision

- **WHEN** a branch name replaces the required commit SHA
- **THEN** generation fails before changing either checkout
