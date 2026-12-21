## Purpose

Keep required-field compliance reports trustworthy when a numbered skill is missing its manifest or the catalog is unavailable.

## ADDED Requirements

### Requirement: Report only complete numbered catalogs

The required-fields command SHALL validate its arguments and resolve the checkout before reporting metadata compliance.

#### Scenario: Incomplete catalog

- **WHEN** no numbered categories exist or a category or its manifest is linked or missing
- **THEN** the command exits unsuccessfully without emitting a partial compliance report

#### Scenario: Completed scan

- **WHEN** every numbered category has a regular manifest
- **THEN** the shared audit reports metadata findings and the lint consumer can distinguish clean and drift outcomes

#### Scenario: Invalid invocation

- **WHEN** an unsupported argument accompanies a request
- **THEN** the command prints usage on stderr and exits with status two
