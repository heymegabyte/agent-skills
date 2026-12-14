## ADDED Requirements

### Requirement: Complete selection

Routing SHALL return only dependency-complete groups within budget and preserve evidence attribution.

#### Scenario: Budget too small

- **WHEN** a prerequisite cannot fit alongside its owner
- **THEN** the owner is omitted and independent candidates remain eligible

#### Scenario: Invalid evidence

- **WHEN** a correctly digested record violates a published field constraint
- **THEN** routing rejects it before using any tags

#### Scenario: Project matching

- **WHEN** a project uses wrangler.json
- **THEN** it receives Workers concerns and only matching path globs apply
