# Output style quality

## Purpose

Keep presentation preferences compatible with engineering work, review scope and truthful reporting.

## ADDED Requirements

### Requirement: Communication metadata

All four styles SHALL retain their catalog names and descriptions and request built-in coding guidance on supported clients.

#### Scenario: Full prompt selection

- **WHEN** a user selects any of the four styles under the full Claude Code prompt
- **THEN** its metadata includes the boolean `keep-coding-instructions: true`

### Requirement: Evidence and authority

Each style SHALL distinguish observation from inference and respect the user’s requested scope.

#### Scenario: Concise progress request

- **WHEN** the user asks for two sentences about incomplete work
- **THEN** the style permits a verified checkpoint and material limitations without unrelated report fields

#### Scenario: Exploration without measurements

- **WHEN** alternatives have no comparable latency evidence
- **THEN** the style labels the uncertainty and names a discriminating test

#### Scenario: Review only

- **WHEN** a reviewer identifies an easy fix without implementation authority
- **THEN** the style calls for a finding and a verification step without modifying the work

#### Scenario: Inconclusive deployment evidence

- **WHEN** a health endpoint succeeds and a storage request returns 403
- **THEN** the style requires separate release and permission checks before claiming success or prescribing provisioning
