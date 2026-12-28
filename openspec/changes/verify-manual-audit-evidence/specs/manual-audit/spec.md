## Purpose

Bind the manual audit to the checked-out revision and require complete evidence for all five checks, including dedicated scanners.

## ADDED Requirements

### Requirement: Complete manual evidence

The manual audit SHALL accept only one report for the checked out revision with five unique results, consistent counts and successful scanner actions.

#### Scenario: Summary without records

- **WHEN** the command emits a zero exit and failure count without the expected checks
- **THEN** the report step fails

#### Scenario: Missing local scanners

- **WHEN** local scanner executables are absent
- **THEN** only their two rows may skip and both dedicated scanner actions must succeed

#### Scenario: Workflow coverage

- **WHEN** a workflow has a short or long YAML extension
- **THEN** include it in pin, YAML and actionlint checks
