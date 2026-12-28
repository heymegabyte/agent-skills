## Purpose

Help agents identify the scope of guidance before applying preferences, mock testing practices or release checks.

## ADDED Requirements

### Requirement: Introductions preserve routing

Each affected rule SHALL explain its task before the first subsection and preserve existing routing metadata.

#### Scenario: Discovery after revision

- **WHEN** the rule catalog is scanned
- **THEN** none of the eight rules has a missing summary and the changelog retains its original dated entries

### Requirement: Isolated fixture guidance

Mock guidance SHALL distinguish controlled errors from unexpected failures.

#### Scenario: Missing fixture

- **WHEN** a demo requests an unregistered API resource
- **THEN** the test blocks the request and reports it without reaching a live provider
