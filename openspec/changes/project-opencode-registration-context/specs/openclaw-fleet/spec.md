## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Paperclip OpenCode instructions carry the canonical context policy

Applicable Paperclip OpenCode instruction entries SHALL contain the exact managed canonical context block. Publication SHALL preserve task instruction bytes and verify the effective entry.

#### Scenario: A registration declares a managed or external bundle

- **WHEN** the rollout prepares the registration's declared entry
- **THEN** it verifies the current entry and records an idempotent projection before using that bundle's authorized publication path
