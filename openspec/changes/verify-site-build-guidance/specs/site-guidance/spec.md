## Purpose

Verify migrated routes and content inputs against actual site behavior, including older paths and missing attribution.

## ADDED Requirements

### Requirement: Reproducible site checks

The guide SHALL distinguish packaged scripts from acceptance criteria and specify evidence for failure paths.

#### Scenario: Migrating a route

- **WHEN** an original path moves
- **THEN** the guide checks the original host, destination and status in serving order and covers routes absent from the new sitemap

#### Scenario: Missing or incomplete input

- **WHEN** profile attribution or typed output is incomplete
- **THEN** the guide omits fabricated fields and prevents invalid slot writes
