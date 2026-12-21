## Purpose

Select an unambiguous deployment target and derive verification and cache purge scope from every supplied change.

## ADDED Requirements

### Requirement: Resolve a specific target

The CLI SHALL identify a single matching local project before returning a successful deployment target.

#### Scenario: Domain with a path pattern

- **WHEN** the matching top-level route includes a path wildcard
- **THEN** the planner uses a concrete hostname and ignores environment-specific route definitions

#### Scenario: Multiple projects claim the hostname

- **WHEN** equally authoritative matches disagree
- **THEN** the command fails and describes the ambiguity in JSON

### Requirement: Preserve decision evidence

A plan SHALL account for every supplied path and intent word and separate known hashed assets from mutable resources.

#### Scenario: A favicon change also touches worker configuration

- **WHEN** a second files option includes Wrangler configuration
- **THEN** the plan selects full verification

#### Scenario: Stable and hashed files

- **WHEN** only one of several assets has a stable public URL
- **THEN** only that URL is recommended for an exact purge
