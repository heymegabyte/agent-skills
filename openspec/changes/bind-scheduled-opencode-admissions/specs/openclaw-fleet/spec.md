## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Scheduled graph admissions bind the configured worker model

Scheduled graph dispatch SHALL bind the plan's validated model to its admission. The gateway SHALL reject a record for another model before marking the admission consumed. Existing records without a model SHALL retain Codex semantics.

#### Scenario: A scheduled OpenCode graph plan uses the strict route

- **WHEN** the scheduler receives an OpenCode runtime and an explicit strict OpenCode graph model
- **THEN** it publishes an admission bound to that model and requires matching host graph evidence before publication
