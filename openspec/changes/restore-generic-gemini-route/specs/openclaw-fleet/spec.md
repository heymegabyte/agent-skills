## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Generic Gemini selects Hydrogen High

The fleet launcher SHALL resolve generic Gemini aliases to the qualified Hydrogen High model and preserve an explicit requested Gemini identifier.

#### Scenario: A coordinator requests generic Gemini

- **WHEN** it requests a generic Gemini alias
- **THEN** the launcher supplies `gemini-4-hydrogen-high` to Antigravity
