## Purpose

Make offline coverage reports agree with local model selection while accounting for packaged profile aliases.

## ADDED Requirements

### Requirement: Consistent profile resolution

Coverage and local resolution SHALL read the same model alias from the first YAML header and SHALL reject an ambiguous or missing model.

#### Scenario: Supported aliases

- **WHEN** a supported alias appears as plain or quoted YAML
- **THEN** coverage and resolution agree on its routing tier

#### Scenario: Invalid profile

- **WHEN** a header is missing, malformed or ambiguous
- **THEN** coverage reports drift and resolution returns a nonzero status without a model

### Requirement: Offline audit report

The audit SHALL count each present profile once and preserve the existing target buckets and JSON value types.

#### Scenario: Missing target

- **WHEN** a required agent is absent
- **THEN** the appropriate missing bucket identifies the agent and the command exits with status 1

#### Scenario: Archive omits profile aliases

- **WHEN** a known alias is absent and its canonical sibling ships in the archive
- **THEN** the CLI resolves and checks the canonical profile without counting a synthetic entry
- **AND** an existing wrong or dangling alias still fails
