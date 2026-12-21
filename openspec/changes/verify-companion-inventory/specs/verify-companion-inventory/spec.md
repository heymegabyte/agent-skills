## Purpose

Check the portable skill inventory independently of native client discovery.

## ADDED Requirements

### Requirement: verify-companion-inventory

The package checker SHALL reject missing or malformed OpenCode instruction and skill lists.

#### Scenario: Verify generated inputs

- **WHEN** a companion list is replaced by a string
- **THEN** package validation fails before publishing
