## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Combined context for scheduled Codex

A qualified scheduled Codex profile SHALL expose the admitted Codebase Memory graph, invocation-local Context Mode evidence, and pinned RTK.

#### Scenario: A registered runner launches a synthetic task

- **WHEN** the scheduler submits a disposable task on the approved Codex route
- **THEN** the host validates the scoped graph receipt, Context Mode call, RTK recovery, and real provider exit
- **AND** the canary records its runner identity and leaves the synthetic remote unchanged

#### Scenario: A provider-backed runner canary is selected

- **WHEN** a caller explicitly selects the Codex context canary
- **THEN** the existing workflow creates an isolated gateway and a disposable local Git remote
- **AND** the host verifies full RTK recall against independent stdout and emits a bounded receipt
- **AND** the project publication step is skipped
