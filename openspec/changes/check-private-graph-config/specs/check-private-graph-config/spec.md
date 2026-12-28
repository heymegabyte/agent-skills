## Purpose

Restrict the optional fleet graph harness to a bounded, private configuration while preserving independent CLI registration.

## ADDED Requirements

### Requirement: Validate the opened configuration

The fleet plugin SHALL parse only a bounded, owner-only regular file through the descriptor used for validation.

#### Scenario: Invalid configuration

- **WHEN** the configured file or a declared path fails validation
- **THEN** keep the CLI backend available, omit the graph harness and emit only a generic error

#### Scenario: File replacement

- **WHEN** the configuration name is replaced after descriptor validation
- **THEN** use only the original descriptor and close it on success or failure
