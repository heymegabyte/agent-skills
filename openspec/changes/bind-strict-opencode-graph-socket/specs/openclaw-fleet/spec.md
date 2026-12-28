## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Strict OpenCode accepts an admitted graph socket

The strict OpenCode fleet launcher SHALL register the guarded graph bridge from a single absolute host-provided Unix socket path. It SHALL use host-provided run metadata and preserve strict provider routing.

#### Scenario: A trusted worker launches OpenCode with a socket

- **WHEN** the strict OpenCode launcher receives the host socket, scoped provider inputs and trusted run metadata
- **THEN** OpenCode receives one guarded graph MCP registration using the socket bridge and the launcher removes the source socket variable from the child environment

#### Scenario: A worker presents conflicting graph inputs

- **WHEN** the host socket is relative or is supplied alongside a graph binding or request
- **THEN** the launcher rejects the attempt before spawning OpenCode
