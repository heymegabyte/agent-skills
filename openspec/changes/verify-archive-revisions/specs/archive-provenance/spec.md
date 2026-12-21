## Purpose

Verify historical decisions against the exact revisions and captured records so later changes cannot silently alter the evidence.

## ADDED Requirements

### Requirement: Revision-bound historical review

The archive verifier SHALL check the base, patch, reviewed revision and candidate separately without modifying the evidence.

#### Scenario: Same task totals but changed subjects

- **WHEN** task identifiers or repository revisions change
- **THEN** reject the candidate despite unchanged totals

#### Scenario: Contradictory digests

- **WHEN** a historical digest differs from retained bytes
- **THEN** identify the exact claim and observed digest and withhold complete verification

#### Scenario: Missing history

- **WHEN** a required object is unavailable
- **THEN** the standalone verification exits unsuccessfully

#### Scenario: Later specification synchronization

- **WHEN** the archive marks synchronization complete
- **THEN** require each historical delta requirement in its named destination and distinguish the two later baseline repairs
