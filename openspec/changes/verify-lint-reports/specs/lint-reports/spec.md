## Purpose

Tell maintainers which checks ran, failed or were skipped. Preserve blocking failures and flag contradictory results in both human and machine reports.

## ADDED Requirements

### Requirement: Reliable composed lint results

The lint command SHALL distinguish advisory errors from drift, count each affected section once and preserve blocking gate semantics.

#### Scenario: Child cannot report

- **WHEN** a child emits malformed output or contradicts its exit status
- **THEN** the report remains valid, classifies the child as failed and exposes the problem in quiet mode

#### Scenario: Added workflow

- **WHEN** a new workflow uses either supported YAML extension
- **THEN** every workflow check receives that file exactly once

#### Scenario: Hard failure

- **WHEN** a blocking check emits a long diagnostic and fails
- **THEN** stdout remains UTF-8 JSON in machine mode and the process returns one
