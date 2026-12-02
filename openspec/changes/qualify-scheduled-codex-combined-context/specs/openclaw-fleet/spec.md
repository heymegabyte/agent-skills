## ADDED Requirements

### Requirement: Combined context for scheduled Codex

A qualified scheduled Codex profile SHALL expose the admitted Codebase Memory graph, invocation-local Context Mode evidence, and pinned RTK.

#### Scenario: A registered runner launches a synthetic task

- **WHEN** the scheduler submits a disposable task on the approved Codex route
- **THEN** the host validates the scoped graph receipt, Context Mode call, RTK recovery, and real provider exit
- **AND** the canary records its runner identity and leaves the synthetic remote unchanged
