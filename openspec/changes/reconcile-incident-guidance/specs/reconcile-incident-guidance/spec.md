## Purpose

Preserve the historical incident record and provide safe, reproducible prevention and recovery procedures for current maintainers.

## ADDED Requirements

### Requirement: Current incident procedures

The guide SHALL distinguish dated observations from reproducible checkout checks and require reconciliation before replay.

#### Scenario: Maintainer checks a hook or router

- **WHEN** a maintainer follows the example
- **THEN** tool selection and argument filtering are distinct and routing checks use shipped commands without changing live settings

#### Scenario: Acknowledgement is lost

- **WHEN** an operation may already have taken effect
- **THEN** the maintainer checks the actual result and records uncertainty before retrying
