## Purpose

Keep client discovery, authorization boundaries and project defaults consistent across repository instruction files.

## ADDED Requirements

### Requirement: Repository guidance preserves client authority

Each source entry SHALL respect user authorization, link to client discovery guidance and keep platform constraints in force.

#### Scenario: Reading an auxiliary entry

- **WHEN** Codex guidance is read from CODEX.md
- **THEN** the reader can locate the default AGENTS.md entry and check overrides

#### Scenario: Reviewing a site without release authority

- **WHEN** a client receives a read-only review request
- **THEN** the repository instructions do not grant deployment authority or unrestricted machine access

#### Scenario: Choosing authentication for a new project

- **WHEN** the client reads the project stack
- **THEN** Better Auth is the default and existing Clerk M2M integrations are preserved
