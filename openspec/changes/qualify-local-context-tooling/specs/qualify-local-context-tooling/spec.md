## Purpose

Qualify local context tools under the host’s existing permissions while preserving diagnostics and preventing repeated execution.

## ADDED Requirements

### Requirement: Local tool provisioning and qualification

The fleet SHALL implement this capability with observable evidence. Pin and verify CBM and Context Mode using existing provisioning and native profile integrations. Extend the qualified RTK owner only where needed.

#### Scenario: Local tools qualify under host authority

- **WHEN** a profile runs an isolated canary with a failed optimization and a command with side effects
- **THEN** the original authorization remains binding, the command runs at most once and complete diagnostics and its real exit status remain recoverable
