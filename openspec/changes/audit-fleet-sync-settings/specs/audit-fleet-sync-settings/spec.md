## Purpose

Preserve operator settings while applying missing fleet defaults and reject unusable provider paths.

## ADDED Requirements

### Requirement: Preserve operator configuration

Synchronization SHALL retain explicit OpenClaw model choices, workspace paths and bootstrap limits while filling absent settings.

#### Scenario: Custom specialist

- **WHEN** an agent already uses an operator-selected model or directory
- **THEN** sync preserves the selection and repeated execution makes no further changes

### Requirement: Reject malformed settings

Synchronization SHALL reject malformed text and invalid collection shapes before rewriting the affected file. Diagnostics SHALL omit private input.

#### Scenario: Invalid provider map

- **WHEN** a map is supplied as an array or string
- **THEN** sync reports failure and leaves the file intact

### Requirement: Executable discovery

Provider discovery SHALL reject directories posing as executable candidates.

#### Scenario: Searchable directory

- **WHEN** a directory named after a provider precedes a real executable
- **THEN** the adapter selects the executable without launching it

### Requirement: Exclusive registry refresh

The CLI SHALL require an explicit offline refresh option, distinguish a skipped refresh from a successful refresh and never run refresh during preview or failed configuration.

#### Scenario: Ordinary sync

- **WHEN** an operator applies settings without declaring exclusive offline gateway access
- **THEN** the CLI reports the skipped refresh without starting OpenClaw

#### Scenario: Explicit refresh

- **WHEN** an operator confirms offline ownership and the registry command fails
- **THEN** the sync reports a failed refresh and exits nonzero
