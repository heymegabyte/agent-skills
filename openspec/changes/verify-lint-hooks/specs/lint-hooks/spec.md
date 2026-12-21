## Purpose

Run repository checks predictably with the selected Node runtime and local tools. Preserve diagnostics and prevent failed checks from appearing successful.

## ADDED Requirements

### Requirement: Deterministic hook results

The hook template SHALL serialize overlapping fixes, preserve failures from required checks, and validate outgoing files on push.

#### Scenario: Captured error

- **WHEN** a required check exits nonzero and its log is written successfully
- **THEN** the hook fails and preserves the diagnostic

#### Scenario: Project tooling

- **WHEN** a clean project installs the configured dependencies
- **THEN** the local lint tools load their configuration and the message checks agree on an emoji-prefixed conventional commit

#### Scenario: Guided commit

- **WHEN** cz-emoji formats a feature subject
- **THEN** both message checks accept its emoji-first header

#### Scenario: Generated messages

- **WHEN** Git generates a merge, revert or fixup message
- **THEN** both checks preserve the generated header
