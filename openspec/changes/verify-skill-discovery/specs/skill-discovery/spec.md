## Purpose

Help people and agents find the right skill through task-specific descriptions and reliable indexes. Report differences between generated copies and source metadata.

## ADDED Requirements

### Requirement: Router metadata parity

The audit SHALL inspect top-level skill directories and Markdown rules using the router's metadata parser.

#### Scenario: Malformed metadata

- **WHEN** a leading header contains duplicate keys, invalid trigger types or no closing delimiter
- **THEN** the report includes one HIGH invalid-frontmatter finding for that file and continues scanning

#### Scenario: Trigger quality

- **WHEN** a non-exempt skill repeats a phrase differing only by case or surrounding spaces
- **THEN** the audit counts one distinct phrase and uses the directory slug for filename comparisons

#### Scenario: Missing introduction

- **WHEN** only comments, quotations and fenced code follow the title before another heading
- **THEN** the report includes a MEDIUM no-summary finding

### Requirement: Advisory reporting

The audit SHALL return zero by default and retain the summary and findings JSON fields for successful scans.

#### Scenario: Explicit gate

- **WHEN** CI mode encounters a HIGH finding
- **THEN** the audit prints the complete report and exits with status one

#### Scenario: Operational failure

- **WHEN** the command receives invalid arguments or cannot scan the catalog
- **THEN** it exits with status two without emitting a success report
