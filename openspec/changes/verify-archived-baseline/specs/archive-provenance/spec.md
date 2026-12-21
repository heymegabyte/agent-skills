## Purpose

Verify historical decisions against the exact revisions and captured records so later changes cannot silently alter the evidence.

## ADDED Requirements

### Requirement: Archived baseline consistency

The archived baseline check SHALL preserve the captured ownership, source divergence, provider observations and target identities when comparing them with the later installation receipt.

#### Scenario: Valid historical capture

- **WHEN** the captured inventory and subsequent installation are checked offline
- **THEN** the original source remains distinguishable from its replacement
- **AND** native destinations and wrapper profiles retain their historical assignments

#### Scenario: Shape-preserving contradiction

- **WHEN** an altered copy changes ownership, chronology, target evidence or provider identity while retaining valid schema shape
- **THEN** the semantic check rejects the contradiction without changing the original records
