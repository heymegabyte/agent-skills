# Specialist prompt routing

## Purpose

Help an agent select narrowly relevant specialist guidance from prompt language while preserving complementary routes and keeping unrelated procedures out of startup context.

## ADDED Requirements

### Requirement: Match concrete specialist intent

The phrase router SHALL discover the compact JSON, website compiler, Semgrep, Cloudflare API and contact capture rules on demand. The parallel orchestration and repository freshness guidance SHALL explain when to dispatch independent work or check the active revision.

#### Scenario: Several capabilities appear together

- **WHEN** a request asks for a compact json-render spec with a contact form and newsletter signup
- **THEN** the compact composition, JSON site workflow and contact capture rules each match once

#### Scenario: Similar words express unrelated intent

- **WHEN** a request asks to compact a JSON log, draft newsletter copy or write a CSS rule
- **THEN** that wording alone does not activate site composition, signup implementation or Semgrep rule authoring respectively

#### Scenario: Existing workflow routes remain discoverable

- **WHEN** the router evaluates requests for parallel delivery, checking a stale clone or generating a website from JSON
- **THEN** the corresponding orchestration, repository freshness or JSON site workflow rule matches

### Requirement: Distinguish portal access from direct administration

The router SHALL preserve the shared Cloudflare Code Mode phrase while differentiating explicit portal and API requests.

#### Scenario: Code Mode requires routing context

- **WHEN** an agent requests Cloudflare Code Mode
- **THEN** both the portal boundary and direct API guidance match

#### Scenario: The caller identifies one interface

- **WHEN** a prompt specifies only the Cloudflare MCP portal or only the Cloudflare API MCP
- **THEN** only the corresponding member of that pair matches
