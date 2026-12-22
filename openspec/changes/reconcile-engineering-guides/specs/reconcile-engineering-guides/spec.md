## Purpose

Keep engineering decisions reproducible across release tools, delivery boundaries and compatibility checks.

## ADDED Requirements

### Requirement: Retirement evidence

Removal guidance SHALL require verified contract scope, reliable usage evidence and a recovery plan.

#### Scenario: Mixed traffic history

- **WHEN** historical and recent calls exist for one route
- **THEN** the example query excludes the route from inactivity candidates

#### Scenario: Deprecating an existing endpoint

- **WHEN** the example applies deprecation metadata
- **THEN** the response retains its original status and content with structured date and HTTP date fields

### Requirement: Engineering controls

The rules SHALL identify applicable checks, ownership boundaries and platform-specific recovery limits.

#### Scenario: Missing evidence

- **WHEN** a required test, consumer inventory or release check is unavailable
- **THEN** report the gap and withhold the dependent release claim
