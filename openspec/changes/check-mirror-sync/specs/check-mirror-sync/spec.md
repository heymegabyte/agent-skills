## Purpose

Synchronize managed mirror text while preserving unrelated file content and keeping checks read-only.

## ADDED Requirements

### Requirement: Explicit check behavior

The command SHALL reject unsupported arguments before scanning, report scan failures and keep check mode read-only.

#### Scenario: Mistyped flag

- **WHEN** a user passes an unsupported argument
- **THEN** the command exits nonzero without editing files

### Requirement: Preserve unrelated content

The synchronizer SHALL restrict managed matches to individual lines of valid UTF-8 text, skip symbolic links and publish each change without modifying external hard links.

#### Scenario: Mixed mirror tree

- **WHEN** a nested mirror contains drift beside a binary file and a multiline example
- **THEN** only the drifted text is updated and a second check reports no drift

#### Scenario: Multiple names for a target

- **WHEN** another path links to the same inode as a drifted mirror
- **THEN** replacing the mirror preserves the other path's bytes
