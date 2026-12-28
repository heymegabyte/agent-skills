## Purpose

Index public skills once, preserve approved aliases and activate portable guidance only for relevant requests without risking the last valid index.

## ADDED Requirements

### Requirement: Portable skill discovery

The router SHALL index regular public skill directories exactly once and keep aliases on their existing root IDs.

#### Scenario: Explicit portable request

- **WHEN** a user names a portable skill or matches its trigger
- **THEN** the local adapter can load the corresponding file under the approved root

#### Scenario: Unrelated prompt

- **WHEN** a portable skill has high local priority
- **THEN** its priority alone does not cause global activation

#### Scenario: Invalid source

- **WHEN** an entry is missing or a public alias targets an unapproved directory
- **THEN** discovery fails before replacing a valid index
