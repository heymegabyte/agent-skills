## Purpose

Translate short or resumed product requests into observable user outcomes and keep unverified controls, jobs and visual states visible until the owner can prove them.

## ADDED Requirements

### Requirement: Hydrate the authorized outcome

For a broad product request, the brief SHALL capture missing workflows and proof of completion. For a continuation it SHALL recover the last authorized goal and preserve the current architecture. It SHALL respect narrow, review-only and headless scope.

#### Scenario: Check a control that looks complete

- **WHEN** a shipped page contains an enabled action
- **THEN** the brief calls for tracing its handler and authorization to the actual effect, checking durable results after reload and exercising error recovery
- **AND** it requires repeated rendered review for the relevant states until two clean passes

#### Scenario: Check a scheduled acquisition job

- **WHEN** the product depends on background acquisition
- **THEN** the brief asks for dated checkpoints, distinct records, reconciliation and searchable samples across runs
- **AND** it distinguishes unverified coverage from a confirmed result

#### Scenario: Preserve focused work

- **WHEN** a narrow change or headless task has no user-facing journey
- **THEN** the brief limits checks to the affected outcomes and preserves the requested scope
