## Purpose

Serve each gateway call from a consistent catalog with predictable errors and a clean protocol stream throughout startup and shutdown.

## ADDED Requirements

### Requirement: Consistent gateway tool contract

The gateway SHALL advertise enforced input constraints, serve each call from a single catalog snapshot and distinguish unknown tools from known tool failures.

#### Scenario: Missing tool

- **WHEN** a client calls a tool outside the manifest
- **THEN** the server returns JSON-RPC invalid parameters while invalid arguments to an advertised tool yield an error result

#### Scenario: Corrupt cached entries

- **WHEN** a cache has current metadata but different entries
- **THEN** the gateway uses the freshly built entries and repairs the cache when writable

### Requirement: Portable stdio lifecycle

The gateway SHALL initialize through a package executable link, reserve stdout for protocol messages and release its watcher on shutdown.

#### Scenario: Client closes input

- **WHEN** a client initializes through a linked command and closes stdin
- **THEN** the process completes without emitting diagnostics into the protocol stream
