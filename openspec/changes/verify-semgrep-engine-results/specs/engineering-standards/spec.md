## Purpose

Detect recurring React, JSON and shell failures with tested Semgrep rules and direct code investigations to tools proven to work in the current checkout.

## ADDED Requirements

### Requirement: Confirm Semgrep fixture results

The advisory fixture runner SHALL require a successful engine exit and complete results for every declared rule.

#### Scenario: Engine omits or contradicts evidence

- **WHEN** a result is missing, malformed, duplicated or inconsistent with a fixture
- **THEN** the runner returns nonzero even when the engine exits successfully

#### Scenario: Full kit verification

- **WHEN** each rule has both annotation types and the engine verifies exactly its positive lines
- **THEN** the runner reports the verified checks and succeeds
