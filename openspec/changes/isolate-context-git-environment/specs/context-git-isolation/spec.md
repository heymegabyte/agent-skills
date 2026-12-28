## Purpose

Keep checkpoint evidence and direct test decisions attached to the caller's chosen checkout.

## ADDED Requirements

### Requirement: Context probes isolate inherited Git settings

The context tools SHALL ignore inherited Git overrides during worktree capture, graph invocation and direct test revision checks while preserving the parent environment.

#### Scenario: A hook identifies another repository

- **WHEN** the requested checkout differs from inherited Git coordinates
- **THEN** capture uses the requested worktree and direct tests bound only to the other commit are rejected

#### Scenario: A checkout is empty

- **WHEN** a graph or worktree caller supplies an empty checkout string
- **THEN** the probe fails before accessing the current directory
