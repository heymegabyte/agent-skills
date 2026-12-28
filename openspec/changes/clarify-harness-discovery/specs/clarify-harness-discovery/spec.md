## Purpose

Provide reproducible diagnostics for client-specific context and account status.

## ADDED Requirements

### Requirement: Separate context and sign-in checks

The portability guide SHALL document an Antigravity account check independent of Gemini CLI and distinguish instruction loading from skill availability.

#### Scenario: Existing session

- **WHEN** the supported login status probe succeeds
- **THEN** the guide explains that another login is unnecessary and model access remains unverified

#### Scenario: Missing executable

- **WHEN** the launcher cannot locate the binary
- **THEN** the guide distinguishes that failure from a signed-out session
