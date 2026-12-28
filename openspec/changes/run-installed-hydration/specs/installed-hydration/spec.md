## Purpose

Verify that installed CLI and adapter entry points produce useful context from the published package and reject invalid requests.

## ADDED Requirements

### Requirement: Installed prompt hydration

All advertised entry points SHALL run under an npm consumer's node_modules directory.

#### Scenario: Verify consumer execution

- **WHEN** npm links the packaged CLI in a fresh local installation
- **THEN** the link produces valid hydration JSON and both adapters produce meaningful context from the package

#### Scenario: Invalid input

- **WHEN** a caller submits a malformed invocation
- **THEN** the CLI exits unsuccessfully without reporting successful hydration
