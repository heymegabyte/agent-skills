## Purpose

Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.

## ADDED Requirements

### Requirement: Ubuntu gateway restores the generic Gemini route

The Ubuntu general gateway SHALL run a verified revision that selects catalogued Hydrogen High for generic Gemini. Activation SHALL respect the current gateway and Paperclip drain gates and keep an exact rollback snapshot.

#### Scenario: The activation gate is closed

- **WHEN** gateway or Paperclip work is active
- **THEN** the operator retains the staged revision and defers the live switch
