## Purpose

Check every authored skill once and separate source failures from advisory findings without counting generated copies or examples.

## ADDED Requirements

### Requirement: Source coverage

Each skill advisory SHALL check authored skill entries once, including nested and portable sources, excluding dependencies, generated projections and directory aliases.

#### Scenario: Incomplete source

- **WHEN** a numbered or portable source lacks its entry or a file cannot be read
- **THEN** the report identifies the source failure and exits unsuccessfully

#### Scenario: Valid document at a boundary

- **WHEN** a multiline description has 1024 Unicode characters or a skill contains exactly 250 lines with a final newline
- **THEN** the advisory does not report an excess

#### Scenario: Example text

- **WHEN** only fenced examples include an exemption, table or flag list
- **THEN** they do not satisfy the advisory

#### Scenario: Advisory findings

- **WHEN** a valid source violates local guidance
- **THEN** JSON reports findings in both modes and only CI requires failure
