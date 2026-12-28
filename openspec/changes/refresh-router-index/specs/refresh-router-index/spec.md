## Purpose

Refresh local search results as metadata changes, reusing embeddings only for unchanged inputs and retaining the last complete index after failures.

## ADDED Requirements

### Requirement: Keep router search results current

The router SHALL keep its local catalog consistent with decoded source metadata.

#### Scenario: Refresh a changed catalog

- **WHEN** the local router reads the current source
- **THEN** A trigger-only edit reuses the vector, an input change invalidates it and a failed rebuild preserves the prior snapshot.
