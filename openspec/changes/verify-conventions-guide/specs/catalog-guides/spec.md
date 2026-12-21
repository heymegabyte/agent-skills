## Purpose

Help offline readers find packaged skills, profiles and conventions through reproducible guides that preserve source content.

## ADDED Requirements

### Requirement: Reliable offline conventions

The offline reference SHALL preserve both source files exactly and SHALL distinguish repository choices from externally verified facts.

#### Scenario: Invalid input

- **WHEN** a source is linked, corrupt or empty
- **THEN** regeneration fails without changing existing output

#### Scenario: Output shares an inode

- **WHEN** the output is a hard link to the index
- **THEN** regeneration preserves the index and leaves a separate derived file

#### Scenario: Release policy

- **WHEN** the current branch is main
- **THEN** the guide follows the authorized main workflow and reserves pull requests for a distinct source branch
