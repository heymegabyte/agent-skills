## Purpose

Reuse bounded history from the same repository while keeping foreign worktrees, malformed receipts and unsafe deployment addresses out of run reports.

## ADDED Requirements

### Requirement: Keep history local and bounded

A fleet packet SHALL exclude the active run, other repositories and linked or invalid records while retaining valid prior evidence.

#### Scenario: Broken and duplicate records

- **WHEN** a receipt is missing, linked, too large, ambiguous or contains malformed JSON
- **THEN** skip it and continue looking for valid project records

#### Scenario: Shared repository name

- **WHEN** another owner has a worktree with the same repository basename
- **THEN** exclude that directory and aliases from the retained worktree hints

### Requirement: Preserve completion evidence

The validator SHALL reject overlong evidence and malformed deployment addresses without silently changing the reported values.

#### Scenario: Unsafe URL

- **WHEN** a deployment URL contains a credential, invalid authority or control character
- **THEN** fail the report without returning the supplied URL
