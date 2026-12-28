## Purpose

Establish who may write to each repository by checking lease history and rejecting stale claims, heartbeats and releases.

## ADDED Requirements

### Requirement: Confirm writer history at every checkpoint

The coordinator SHALL verify receipt order, identity, holder, generation, timing, action and
resulting writer state before trusting a saved lease.

#### Scenario: Incomplete recovery

- **WHEN** a saved recovery omits its replacement claim or precedes expiry
- **THEN** validation rejects the history even when its snapshot checksums match

#### Scenario: Holder repeats a claim

- **WHEN** the current holder requests its unexpired lease again
- **THEN** the response refers to existing persisted evidence without renewing the lease

#### Scenario: Repository clocks

- **WHEN** a lease operation predates the latest event for that repository
- **THEN** it fails without rewriting the previous valid state or blocking an independent repository

#### Scenario: Same holder reacquires a repository

- **WHEN** a prior generation's heartbeat or release arrives after reacquisition
- **THEN** the mutation requires the current lease ID and preserves the replacement on mismatch
