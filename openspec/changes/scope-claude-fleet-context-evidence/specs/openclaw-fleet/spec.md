## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Guarded Claude retrieves evidence from a trusted Context Mode store

A guarded Claude fleet turn SHALL use the task's authorized Context Mode store and a verified native tool policy. A task's evidence configuration SHALL remain isolated from another store for the same checkout.

#### Scenario: A task retrieves a stored diagnostic

- **WHEN** the current checkout has scoped synthetic evidence in the authorized store
- **THEN** Claude can retrieve the diagnostic through the permitted search tool
- **AND** a different store for the same checkout cannot retrieve that evidence
