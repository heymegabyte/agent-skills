## Purpose

Require the host pipeline to validate the exact checkout, commit and authorized ownership scope it will rely on.

## ADDED Requirements

### Requirement: Verify local Git evidence independently

The pipeline SHALL verify materialized artifacts, worker state and final review against the explicitly selected checkout and direct commits.

#### Scenario: A hook identifies a foreign clone

- **WHEN** a revision exists only in a different clone selected by inherited Git variables
- **THEN** that revision cannot satisfy review or materialization checks

#### Scenario: A replacement changes ancestry

- **WHEN** replacement metadata makes an unrelated commit appear reachable
- **THEN** the worker cannot use it as a prerequisite

#### Scenario: Independent worker changes revision

- **WHEN** a Git-backed worker advances after checkout verification and before launch
- **THEN** the launcher refuses to run even when there are no prerequisite tasks

### Requirement: Authorize canonical ownership declarations

The local approval adapter SHALL require distinct changes with nonempty repository-relative paths inside their approved scope.

#### Scenario: A replacement planner returns a traversal

- **WHEN** an approved prefix is followed by a parent path segment
- **THEN** the adapter rejects the draft before returning authority
