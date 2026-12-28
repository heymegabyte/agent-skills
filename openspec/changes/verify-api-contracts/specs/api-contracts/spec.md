## Purpose

Keep generated clients, route definitions and database pagination consistent about API versions and the end of a collection.

## ADDED Requirements

### Requirement: Preserve a single versioned contract

The architecture guides SHALL use a single collection shape and SHALL define the version prefix once. The SQL example SHALL advance by the final returned key and omit a terminal cursor.

#### Scenario: An exactly full terminal page

- **WHEN** the remaining rows exactly equal the requested limit
- **THEN** the result contains those rows, a false continuation flag and no cursor

#### Scenario: Generated paths match the application

- **WHEN** the consumer mounts the documented router
- **THEN** its list and create operations use the same path with one version prefix and different operation identifiers
