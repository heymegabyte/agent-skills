## Purpose

Prevent incomplete audit results from being reported as universal guarantees.

## ADDED Requirements

### Requirement: Report the limits of audit evidence

Each profile SHALL define the scope of a finding, the evidence needed to support it and the treatment of missing data.

#### Scenario: Accessibility automation passes

- **WHEN** manual checks remain outstanding
- **THEN** the auditor records incomplete coverage and withholds a conformance claim

#### Scenario: Retry succeeds

- **WHEN** a test passes only after a retry
- **THEN** QA reports the flaky outcome and preserves the original failure

#### Scenario: Performance evidence is limited to the lab

- **WHEN** field data is unavailable
- **THEN** the engineer reports field status as unknown

#### Scenario: Search markup validates

- **WHEN** a page meets syntax and eligibility requirements
- **THEN** the auditor records those checks separately from observed indexing and search appearances
