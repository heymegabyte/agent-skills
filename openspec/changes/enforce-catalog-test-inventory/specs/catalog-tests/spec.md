## Purpose

Keep root tests discoverable, validate readiness against real repository evidence and distinguish unsupported platform checks from successful runs.

## ADDED Requirements

### Requirement: Cover root tests

The catalog SHALL discover root Node and Python test files, explicitly account for dedicated checks and report child failures.

#### Scenario: New test

- **WHEN** a root test file is added
- **THEN** the default suite runs it unless a dedicated command explicitly covers it

#### Scenario: Missing or stale dedicated command

- **WHEN** a dedicated test disappears or is dropped from its command
- **THEN** validation fails before catalog tests start

### Requirement: Exercise real readiness

The scenario evaluator SHALL derive readiness from controlled repository evidence and reproduce the committed report.

#### Scenario: Single provider

- **WHEN** the controlled single-provider evaluation runs
- **THEN** its repository requirement is satisfied and its output still describes sequential review

### Requirement: Distinguish host support

Checkout tests SHALL exercise portable Git validation separately from Linux directory exchange.

#### Scenario: Unsupported host

- **WHEN** atomic exchange is unavailable on the current platform
- **THEN** the test verifies explicit refusal and reports the Linux-only case as skipped
