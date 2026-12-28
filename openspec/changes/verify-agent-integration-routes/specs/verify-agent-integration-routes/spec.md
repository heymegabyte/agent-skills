## Purpose

Ensure agents distinguish declared integrations from operational evidence and report unavailable checks truthfully.

## ADDED Requirements

### Requirement: Exact MCP registration

The inventory SHALL exit nonzero for unresolved named references while retaining diagnostic rows.

#### Scenario: Similar server names

- **WHEN** only prefix matches exist
- **THEN** the result identifies the mismatch or ambiguity and exits nonzero

### Requirement: Portable browser evidence

Verification profiles SHALL preserve a project runner path without requiring a user-level Playwright MCP registration.

#### Scenario: Browser suite unavailable

- **WHEN** a reviewer lacks the required browser evidence
- **THEN** it reports incomplete coverage and identifies the missing prerequisite
