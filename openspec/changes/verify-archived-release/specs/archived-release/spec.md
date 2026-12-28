## Purpose

Reconstruct SDK qualification and adoption offline so later publication evidence cannot erase earlier release failures.

## ADDED Requirements

### Requirement: Historical SDK release consistency

The offline review SHALL preserve the distinction between blocked qualifications, the failed rehearsal and the later controlled adoption.

#### Scenario: Crossed qualification evidence

- **WHEN** a run URL points to a different run or two jobs repeat an identity
- **THEN** the cross-file check rejects the history even when the receipt schema accepts it

#### Scenario: Controlled adoption

- **WHEN** the delivery trace and consumer manifest agree with the archived publication
- **THEN** the check verifies the pinned resolution, registry path and exact lockfile digest

#### Scenario: Divergent evidence

- **WHEN** a recorded date, registry observation, archive identity or consumer integration no longer agrees with related evidence
- **THEN** verification fails without mutating the archive or accessing the registry
