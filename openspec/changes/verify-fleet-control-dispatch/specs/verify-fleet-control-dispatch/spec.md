## Purpose

Prevent accidental writes from misunderstood CLI requests and distinguish local checks from verified fleet health.

## ADDED Requirements

### Requirement: Validate before dispatch

The controller SHALL reject unsupported arguments before starting an operation and preserve failures from delegated commands.

#### Scenario: Unsupported wiki preview

- **WHEN** a caller requests a wiki sync with an unrecognized preview flag
- **THEN** the controller exits unsuccessfully without starting the adapter

### Requirement: Honest local telemetry status

The status command SHALL distinguish absence from unavailable evidence and never print raw receipt content.

#### Scenario: An input cannot be inspected

- **WHEN** a legacy spool is unsafe or malformed or the journal cannot be read
- **THEN** the command emits a failed local status, retains valid independent counts and exits nonzero
