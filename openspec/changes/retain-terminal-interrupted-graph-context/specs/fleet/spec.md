## Purpose

Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.

## ADDED Requirements

### Requirement: Interrupted terminal graph handoff

The scheduler SHALL bind incomplete evidence after a failed coordinator call only when the exact graph admission has both host query and terminal receipts.

#### Scenario: A terminal worker leaves an incomplete report

- **WHEN** the coordinator fails and both host receipts match the original admission
- **THEN** the retained checkpoint binds the current checkout and evidence digest
- **AND** the failed result remains ineligible for publication or automatic redispatch
