## Purpose

Keep local provider selection and isolation evidence unambiguous across the JavaScript runtime boundary.

## ADDED Requirements

### Requirement: Validate local launcher inputs

The factory SHALL reject unsupported providers, invalid receipt data and unsafe directory arguments before dispatch.

#### Scenario: Incorrectly typed flags

- **WHEN** isolation or egress is a string instead of a boolean
- **THEN** the launcher rejects the evidence

#### Scenario: Ambiguous paths

- **WHEN** the checkout or worktree is relative or traverses to a parent directory
- **THEN** no executable or task arguments are produced for that path

#### Scenario: Literal worker prompt

- **WHEN** assigned details include option-like text, spaces or multiple lines
- **THEN** the provider receives a single prompt argument after the fixed options
