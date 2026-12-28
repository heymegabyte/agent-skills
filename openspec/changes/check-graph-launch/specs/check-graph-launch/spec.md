## Purpose

Report trustworthy graph worker outcomes and keep launch inputs within their declared limits.

## ADDED Requirements

### Requirement: Validate launch inputs

The worker SHALL enforce a 64 KiB private credential limit during reading, reject invalid UTF-8 and require a positive representable timeout at launch. Optional Codex accounting SHALL require a regular executable.

#### Scenario: Invalid credential or deadline

- **WHEN** a credential changes length during reading, has invalid encoding or the deadline is invalid
- **THEN** the worker rejects the request without starting the provider

#### Scenario: Directory named rtk

- **WHEN** the optional accounting executable is a directory
- **THEN** the worker leaves accounting disabled

### Requirement: Validate results before reporting success

The worker SHALL validate nonblank result text before returning exit zero and remove the staged home after child closure.

#### Scenario: Incomplete output

- **WHEN** a launcher exits successfully without a usable text result
- **THEN** the worker rejects the result and removes its temporary home
