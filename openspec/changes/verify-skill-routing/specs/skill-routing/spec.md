## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Consistent selection

The router SHALL select and count skills from one discovered catalog and use lexical retrieval when no semantic result qualifies.

#### Scenario: A second checkout publishes during routing

- **WHEN** the shared index changes after discovery
- **THEN** the current route retains the original skill, dependencies and costs

#### Scenario: No useful semantic match

- **WHEN** vectors are absent or every score misses the threshold
- **THEN** the router uses local matching and skips embedding requests for an empty index

### Requirement: Unambiguous inputs

The router SHALL reject malformed route options, oversize prompts and duplicate research fields before selection.

#### Scenario: A scope flag lacks a value

- **WHEN** a scope option is missing its argument
- **THEN** the router rejects the command before routing
