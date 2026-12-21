## Purpose

Make site builds reproducible from approved inputs and executable examples, with explicit evidence for missing content, broken assets and release outcomes.

## ADDED Requirements

### Requirement: Executable acceptance examples

The site guide SHALL distinguish source evidence, approved features and deployment results and supply valid machine-readable examples.

#### Scenario: Reproducible build

- **WHEN** an approved template release is pinned and a newer one exists
- **THEN** the build checks the original release against its recorded identity and retains unchanged slots only if every dependency matches

#### Scenario: Example checks

- **WHEN** the local checks read JSON, SQL and the example stream
- **THEN** the brand fixture passes the real validator, invalid metadata fails, repeated referrals and negative balances are rejected and each event has complete framing

#### Scenario: Missing evidence

- **WHEN** source details, portraits or owner consent are absent
- **THEN** the guide requires a recorded exclusion or a verified fallback without inventing details

#### Scenario: Missing asset

- **WHEN** a requested R2 object is absent
- **THEN** a missing route remains a 404 and an unexpected failure remains a 500 even if the branded fallback is unavailable
