## Purpose

Return bounded evidence from verified tool responses, clean up worker processes and attribute diagnostics to the correct workspace location.

## ADDED Requirements

### Requirement: Validate workflow evidence

The client SHALL use negotiated tool results, preserve bounded evidence and clean up its worker.

#### Scenario: Invalid server reply

- **WHEN** a response has an invalid envelope or malformed tool content
- **THEN** file inspection reports its bounded fallback and never presents the reply as evidence

#### Scenario: Large evidence

- **WHEN** a valid search result exceeds the default stream limit within the supported frame budget
- **THEN** the client returns a focused excerpt within the serialized budget

#### Scenario: Slow shutdown

- **WHEN** the worker ignores EOF after a successful response
- **THEN** the client reaps it without substituting a query timeout for the result

### Requirement: Attribute local failures

Diagnostics SHALL resolve relative frames within the supplied workspace and identify the old location of a whole-file deletion.

#### Scenario: Relative frame

- **WHEN** the caller runs outside the workspace
- **THEN** the first error reports the workspace frame while excluding external and vendor frames

#### Scenario: Deleted file

- **WHEN** the patch deletes a file
- **THEN** the diagnostic identifies its old path and old hunk line
