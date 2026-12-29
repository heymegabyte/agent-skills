## Purpose

Keep ownership, provider access and recovery consistent when multiple clients can perform the same task.

## ADDED Requirements

### Requirement: Bound routing to the caller

Each client SHALL prefer the approved primary portal for covered tools, keep Composio on the authorized LiteLLM route, and preserve the current issue owner during orchestration.

#### Scenario: No Orca
- **WHEN** Orca is absent and no dispatch is outstanding
- **THEN** choose an available bounded native worker or serial execution

#### Scenario: Lost receipt
- **WHEN** a write or dispatch may have happened
- **THEN** reconcile against the original target and do not retry on another route

#### Scenario: Wrong identity
- **WHEN** a user, tenant or grant cannot be verified
- **THEN** stop that action and allow independent work only

#### Scenario: Portal differences
- **WHEN** a client lacks a repository filesystem
- **THEN** use its supported packaged skill or account controls and verify activation independently
