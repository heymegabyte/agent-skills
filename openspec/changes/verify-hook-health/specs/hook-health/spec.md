## Purpose

Report missing hook scripts and uncertain command references without running commands or revealing log contents.

## ADDED Requirements

### Requirement: Static command inspection

The reporter SHALL inspect command-hook declarations without running them. It SHALL distinguish verified file presence, missing files and unchecked shell expressions.

#### Scenario: Missing file

- **WHEN** a supported script reference in shell or exec form resolves to a missing file
- **THEN** count the entry as missing and return status 1 in CI

#### Scenario: Invalid settings

- **WHEN** a malformed command or group prevents a reliable inspection
- **THEN** report a failure and prevent a clean CI result

#### Scenario: Unsupported expression

- **WHEN** static resolution would require executing a command or evaluating a pipeline
- **THEN** label the entry unchecked and omit the expression from the report

#### Scenario: Optional logs

- **WHEN** the operator requests recent log diagnostics
- **THEN** read a bounded tail and report counts without raw log lines or action on hook configuration
