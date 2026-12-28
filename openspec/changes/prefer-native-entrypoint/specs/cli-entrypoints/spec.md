## Purpose

Keep imports free of command execution while supporting checkout aliases.

## ADDED Requirements

### Requirement: Module identity governs CLI execution

Each shared CLI guard SHALL respect the runtime's entrypoint flag, including false, before attempting path comparison.

#### Scenario: Filename passed as data

- **WHEN** an eval script imports a utility whose path is also the first argument
- **THEN** importing it does not run its command

#### Scenario: Installed checkout alias

- **WHEN** the command is launched directly through a symlink
- **THEN** its command executes once

#### Scenario: Metadata unavailable

- **WHEN** an older runtime omits the main flag
- **THEN** compare physical filenames only for eligible file launches
