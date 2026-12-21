## Purpose

Ensure rule pack membership reports describe the checked inventory.

## ADDED Requirements

### Requirement: Check local rule declarations

The checker SHALL verify local rule files and detect claims following a UTF-8 signature.

#### Scenario: Unavailable inventory

- **WHEN** the rules directory is missing or a rule is a symbolic link
- **THEN** the checker fails before reporting success

#### Scenario: Signed UTF-8 input

- **WHEN** a rule with a UTF-8 byte order mark claims a missing pack
- **THEN** both the report and release validator reject it

### Requirement: Publish a complete report

The checker SHALL validate arguments and preserve JSON metadata, pass, fail, skip and exit counts.

#### Scenario: Invalid invocation or incomplete data

- **WHEN** an unsupported option is supplied or required report data is missing
- **THEN** the checker exits unsuccessfully without a success report

#### Scenario: Ordinary drift

- **WHEN** one of two claims is incorrect
- **THEN** JSON reports one pass and one failure and human mode writes its diagnostic to stderr
