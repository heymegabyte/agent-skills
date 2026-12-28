## Purpose

Prevent a predictable partial update when generated destinations share storage.

## ADDED Requirements

### Requirement: Check planned replacement identities before writing

The generator SHALL reject two changed destinations with the same device and inode before any output mutation, including with explicit overwrite.

#### Scenario: Two output files share an inode

- **WHEN** a skill or tool server would replace both names
- **THEN** preserve both names, their contents and any missing planned files

#### Scenario: Only one name requires replacement

- **WHEN** the other name already matches its planned bytes
- **THEN** allow explicit replacement of the changed name and preserve the matching file
