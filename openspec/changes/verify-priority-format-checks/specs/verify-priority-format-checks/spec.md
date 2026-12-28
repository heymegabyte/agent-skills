## Purpose

Keep the priority gate aligned with the frontmatter that the installed skill router actually reads.

## ADDED Requirements

### Requirement: Validate decoded priority declarations

The checker SHALL inspect canonical rules, root skills and portable skills exactly once and require each declared priority to decode as a positive integer.

#### Scenario: Portable priority

- **WHEN** a portable skill declares a string label or a fractional value
- **THEN** the CI check fails with the affected path

#### Scenario: Legitimate syntax

- **WHEN** an integer has a trailing YAML comment or appears in a flow mapping
- **THEN** the checker accepts it

#### Scenario: Incomplete catalog

- **WHEN** catalog discovery fails or an option is unknown
- **THEN** the command exits unsuccessfully without printing a clean report
