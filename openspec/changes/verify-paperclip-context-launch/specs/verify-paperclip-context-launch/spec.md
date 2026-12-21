## Purpose

Preserve Paperclip run isolation and the pinned Codex evidence transport on supported Unix hosts.

## ADDED Requirements

### Requirement: Portable private launch

The launcher SHALL verify absolute canonical paths, a pinned regular server and private owner-only state before execution.

#### Scenario: Valid run

- **WHEN** the registered adapter provides valid inputs on macOS or Linux
- **THEN** the server receives its run directory, Codex argument and unmodified protocol streams

#### Scenario: Unsafe input

- **WHEN** identity, executable, digest, directory permissions or canonical paths fail verification
- **THEN** the launcher refuses startup without running the server or repairing an existing directory
