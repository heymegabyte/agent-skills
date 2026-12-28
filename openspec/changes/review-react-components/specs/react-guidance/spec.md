## Purpose

Guide React composition through verified shared exports while protecting tenant boundaries and resolving stale edits and editor cleanup.

## ADDED Requirements

### Requirement: React composition guidance

The three build guides SHALL use shared React surfaces, preserve original capability coverage and distinguish verified package exports from proposed adapter contracts.

#### Scenario: A builder follows the document editor guide

- **WHEN** saves compete or the editor unmounts during initialization
- **THEN** the guide explains revision conflicts and disposal of the editor

#### Scenario: A builder pages through admin records

- **WHEN** filters change or an administrator moderates content
- **THEN** reads and writes are scoped to the authorized tenant, table ordering is stable and a stale mutation cannot overwrite newer changes
