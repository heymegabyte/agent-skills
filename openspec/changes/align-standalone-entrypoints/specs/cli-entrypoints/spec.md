## Purpose

Keep imports free of command execution while supporting checkout aliases.

## ADDED Requirements

### Requirement: Standalone commands use module identity

Each standalone command SHALL consult the shared entrypoint helper before dispatching CLI work.

#### Scenario: Module path is input data

- **WHEN** a script imports the effort planner with its filename as an argument
- **THEN** no CLI output is produced

#### Scenario: Command reached through alias

- **WHEN** a user runs the effort planner through a symlink
- **THEN** it prints exactly one plan

#### Scenario: Installed JavaScript utilities

- **WHEN** the installed package is loaded under node_modules
- **THEN** the build checker, audit, architecture and ownership utilities import without executing commands or requiring global TypeScript loader changes
