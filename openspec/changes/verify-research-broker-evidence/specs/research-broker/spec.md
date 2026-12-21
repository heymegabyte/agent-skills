## Purpose

Admit only complete, current research tied to the original request and verify that the router acknowledges the same evidence.

## ADDED Requirements

### Requirement: Admit verified research only

The rail SHALL bind completed results to their request, retained claims and cited sources.

#### Scenario: Incomplete evidence

- **WHEN** a result is partial, stale, incorrectly scoped or inconsistent
- **THEN** no successful receipt or queued router artifact results

### Requirement: Isolate broker processes

The runner SHALL bound output and execution and restrict credentials to the broker.

#### Scenario: Router acknowledgment

- **WHEN** the router responds to a retained artifact
- **THEN** require the post-research pass and the same artifact identifier before accepting the route
