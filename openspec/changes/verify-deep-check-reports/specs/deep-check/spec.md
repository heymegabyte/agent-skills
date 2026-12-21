## Purpose

Give reviewers current scanner reports and preserve execution failures even when findings are advisory.

## ADDED Requirements

### Requirement: Produce independently verifiable review evidence

The deep check SHALL preserve selected scanner reports and return nonzero on execution failure or unusable duplication evidence.

#### Scenario: Knip execution error

- **WHEN** a Knip invocation fails despite advisory findings mode
- **THEN** continue the requested checks and return the first failure code

#### Scenario: Repeated runs

- **WHEN** a scanner claims success without producing a report in a later invocation
- **THEN** reject the missing report even if a previous run succeeded

#### Scenario: Repository configuration

- **WHEN** a supported repository config specifies exclusions
- **THEN** let jscpd apply that config without a replacement ignore argument

#### Scenario: Invalid plans

- **WHEN** the requested mode, version or token count is invalid
- **THEN** fail before running scanners or writing evidence even during a dry run
