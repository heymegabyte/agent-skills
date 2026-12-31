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

### Requirement: Preserve local work during repository checks

Freshness guidance SHALL distinguish the checked-out branch, the verified remote default and the authorized target. It SHALL preserve unrelated and unpublished changes, including generated files.

#### Scenario: A clean checkout trails a non-main default

- **WHEN** the remote advertises another default branch and the clean local target branch is strictly behind it
- **THEN** guidance permits only an authorized fast-forward to the verified target

#### Scenario: The original checkout is unsafe to update

- **WHEN** the checkout is dirty, detached, on another branch, ahead or diverged
- **THEN** the original checkout remains intact and any authorized integration starts separately from the verified target with only approved changes

#### Scenario: Network or write access is outside scope

- **WHEN** the request is offline or review-only
- **THEN** the agent respects the network and mutation limits and reports which freshness evidence remains unavailable

### Requirement: Recognize requests by the outcome the user names

The initial preview SHALL prefer concrete phrases over incidental terms within the existing budget. Named skills SHALL retain precedence. Previewing a guide SHALL confer no authority to change a host, contact a service or modify a task.

#### Scenario: Operational prompts use everyday language

- **WHEN** a user mentions a singular Orca context error, a Paperclip issue, or an hourly Git backup
- **THEN** the preview includes the corresponding Orca, Paperclip coordination or host ownership guide

#### Scenario: Delivery prompts mix several topics

- **WHEN** a user requests a theme.tools and json-render SaaS, describes unwired controls or asks for UI inspection and data freshness
- **THEN** the preview preserves JSON site composition or product outcome guidance ahead of less specific topics and offers at most three implicit suggestions

#### Scenario: A narrow task shares a word

- **WHEN** a prompt asks to edit backup copy, label a paperclip icon or change a JSON log
- **THEN** those terms alone do not load host setup, Paperclip coordination or site composition
