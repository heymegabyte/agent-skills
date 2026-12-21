## Purpose

Show which repositories actually contain the required fleet artifacts and generate fresh disclosure and tracing defaults where needed.

## ADDED Requirements

### Requirement: Report verified fleet artifacts

The fleet command SHALL return success only when at least one repository is present and all nine required artifacts are ready in every repository with no processing failure.

#### Scenario: Preserved repository

- **WHEN** an operator preserves a repository with frontend public assets
- **THEN** the command counts those assets without creating files and names any missing artifacts

#### Scenario: Invalid manifest or write failure

- **WHEN** a manifest is malformed or an artifact cannot be written
- **THEN** the command preserves the invalid data, reports incomplete results and counts successful repositories independently

#### Scenario: CLI failure

- **WHEN** discovery is empty or a required artifact is incomplete
- **THEN** the command prints its summary and exits unsuccessfully

### Requirement: Generate fresh defaults

New disclosure templates SHALL use a bounded future expiry and generated page contexts SHALL preserve valid unsampled trace input and produce independent fallback identifiers.

#### Scenario: Repeated page builds

- **WHEN** callers omit trace context
- **THEN** separate invocations receive different trace identifiers
