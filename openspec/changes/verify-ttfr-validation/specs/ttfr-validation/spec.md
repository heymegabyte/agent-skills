## Purpose

Compare paint timings only under verified, comparable conditions and retain distinct run histories for reliable regression checks.

## ADDED Requirements

### Requirement: Require measured paint evidence

The validator SHALL verify the effective viewport and cold-cache network profile, evaluate unrounded FCP and LCP in milliseconds and use compatible passing history only.

#### Scenario: Missing or invalid evidence

- **WHEN** a measurement is absent or the audit profile differs
- **THEN** the CLI exits 2 without recording a passing baseline

#### Scenario: Budget violation or regression

- **WHEN** either measurement exceeds its budget or worsens by more than five percent against a comparable pass
- **THEN** the CLI records the result and exits 1

#### Scenario: Concurrent history

- **WHEN** two runs finish within one second
- **THEN** the CLI preserves both records
