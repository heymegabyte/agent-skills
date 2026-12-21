## Purpose

Keep packaged validators, guides and reporting tools aligned with the reviewed repository versions.

## ADDED Requirements

### Requirement: Package parity for local guidance

The npm archive SHALL contain the matching rules, reference guides, validators and reporting helpers.

#### Scenario: Published files differ

- **WHEN** a required file is missing or its contents differ from the source checkout
- **THEN** the package verification command fails and identifies the affected file
