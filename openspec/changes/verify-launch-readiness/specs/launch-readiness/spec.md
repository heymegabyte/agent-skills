## Purpose

Tie launch announcements to current observations of a single release and guide owners through verified sitemap submission.

## ADDED Requirements

### Requirement: Check current launch observations

The launch guide SHALL require fresh, successful observations tied to one origin, deployment and release before any announcement and show the supported sitemap submission method.

#### Scenario: Another release took over

- **WHEN** the final deployment identity differs from the observed candidate
- **THEN** the decision blocks launch communications

#### Scenario: Canonical root property

- **WHEN** the owner supplies a verified HTTPS root URL-prefix property
- **THEN** the example constructs a PUT request with two separately encoded path parameters

#### Scenario: Checklist matches the launch guide

- **WHEN** an operator opens the checklist
- **THEN** the same seven required stages precede communications with explicit quality gates
