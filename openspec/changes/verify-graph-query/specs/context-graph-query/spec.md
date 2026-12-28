## Purpose

Let packaged graph queries return current, verifiable evidence or a clear fallback when the checkpoint is unavailable.

## ADDED Requirements

### Requirement: Executable graph query bundle

A staged runtime SHALL load the graph query entrypoint and publish the established fallback without a source checkout.

#### Scenario: Missing checkpoint in an isolated bundle

- **WHEN** an impact request has well-formed arguments and an unavailable checkpoint
- **THEN** the publisher records one fallback and the query exits with status 75

#### Scenario: Unlisted publisher

- **WHEN** the manifest includes a different Python program
- **THEN** the revision reader rejects the manifest

### Requirement: Validate evidence requests

The query CLI SHALL reject malformed coverage or tool inputs before loading state or publishing a fallback. Both binding modes SHALL recheck state and expiry after worktree capture.

#### Scenario: Invalid path or option

- **WHEN** a path is ambiguous or a typed impact option is invalid
- **THEN** the CLI returns a usage error without writing to the workspace

#### Scenario: Checkpoint changed during capture

- **WHEN** the stored state changes before an ordinary binding is issued
- **THEN** the CLI withholds the binding
