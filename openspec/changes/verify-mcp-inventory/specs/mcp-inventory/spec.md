## Purpose

Trace selected MCP requirements to implementation tasks and current live verification before claiming successful execution.

## ADDED Requirements

### Requirement: Traceable selected records

An MCP inventory SHALL contain one selected record per selected ID with unambiguous local task and verification IDs and task coverage for every requirement.

#### Scenario: Incomplete scope or task coverage

- **WHEN** validation sees a pending ID, conflicting requirement classification or an unassigned requirement
- **THEN** it reports the record or scope and the CLI rejects the inventory

### Requirement: Current execution evidence

A verified execution claim SHALL have known prerequisites and passing latest live evidence.

#### Scenario: Superseded observation

- **WHEN** a live failure follows or coincides with a live pass
- **THEN** the inventory cannot claim verified execution until a later live pass resolves the result
