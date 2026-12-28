## Purpose

Reconcile known Paperclip issues without losing human notes, duplicating writes or mistaking completed checklists for proof of delivery.

## ADDED Requirements

### Requirement: Reconcile only known issue state

The bridge SHALL distinguish a verified absence from an incomplete discovery, retain human notes and verify the issue after a mutation.

#### Scenario: Failed discovery

- **WHEN** discovery fails or returns a malformed or possibly truncated page
- **THEN** sync fails before any write

#### Scenario: Existing duplicate issues

- **WHEN** multiple titles start with the exact issue marker
- **THEN** choose the earliest dated issue deterministically, retain its human notes and report remaining IDs without mutating those issues

#### Scenario: Missing confirmation

- **WHEN** the mutation response or readback is inconsistent with the requested issue
- **THEN** the result records failure and never retries the write

#### Scenario: Local preview

- **WHEN** a dry run succeeds
- **THEN** the CLI exits successfully and reports no delivery

#### Scenario: Checked tasks

- **WHEN** every task is checked but no separate delivery proof exists
- **THEN** a new issue starts in todo and its description grants no publication authority

#### Scenario: Missing triad target

- **WHEN** a requested checkout is absent
- **THEN** keep a failed row for the target and return an unsuccessful aggregate result
