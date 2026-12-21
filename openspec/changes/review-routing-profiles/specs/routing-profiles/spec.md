## Purpose

Select only the catalog guidance needed for a deliverable and preserve ownership and authorization when a request moves into implementation.

## ADDED Requirements

### Requirement: Resolve catalog routes from the active source

Every listed category reference, rule and agent alias SHALL resolve to the shared catalog. Profiles SHALL select the smallest applicable route for the requested deliverable.

#### Scenario: A project contains both a public website and a private admin panel

- **WHEN** the request changes only the admin panel
- **THEN** select the internal-tool guidance and applicable user-interface checks without automatically loading marketing or billing modules

#### Scenario: A user asks about an SDK

- **WHEN** the deliverable is a client package
- **THEN** select developer tooling and add API contracts only when applicable

### Requirement: Use supported process guidance

The manual command SHALL route durable work through one owner per OpenSpec change and preserve authorization boundaries.

#### Scenario: A material change has multiple tests

- **WHEN** the command assigns work
- **THEN** the owner implements and verifies the whole change and independent reviewers report findings

#### Scenario: A request is read-only

- **WHEN** no durable mutation is requested
- **THEN** avoid creating synthetic change artifacts or publishing
