## Purpose

Give maintainers a complete, parseable account of rule metadata and visible summaries using the router’s interpretation of YAML.

## ADDED Requirements

### Requirement: Report consistent metadata

The audit SHALL use the router's YAML interpretation for top-level rules and skills, preserve advisory outcomes and finish writing every JSON report.

#### Scenario: Catalog with mixed metadata

- **WHEN** valid, invalid and absent headers occur alongside numbered and unnumbered skills
- **THEN** inspect all entries, isolate malformed metadata and omit advisory findings for absent headers

#### Scenario: Observable summaries

- **WHEN** the title only precedes hidden comments, sample code or another heading
- **THEN** report the absent summary

#### Scenario: Pipe and status

- **WHEN** the audit produces a large advisory report under CI
- **THEN** the entire report remains parseable and exits successfully

#### Scenario: Invalid input

- **WHEN** the caller supplies invalid options or an unreadable or empty catalog
- **THEN** report an operational failure without producing a successful audit

#### Scenario: Historical index

- **WHEN** the rules changelog declares an explicit empty trigger list
- **THEN** discovery accepts that list and retains checks for missing fields, malformed headers, absent summaries and empty lists on other rules
