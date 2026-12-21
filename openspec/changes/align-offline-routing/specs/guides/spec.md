## Purpose

Help readers follow current skill routes and distinguish skills from agent aliases while preserving the original offline guide content.

## ADDED Requirements

### Requirement: Resolve examples and distinguish inventories

Every documented route SHALL use active categories and the index SHALL distinguish numbered
and named skill references from agent aliases.

#### Scenario: A category retires

- **WHEN** an example references a category removed from the router
- **THEN** the documentation tests reject the obsolete route

### Requirement: Preserve offline guide boundaries

The generator SHALL keep the index, heading and source separated and retain existing ordinary permissions.

#### Scenario: Index without a trailing newline

- **WHEN** the index ends with a bullet instead of a line ending
- **THEN** the full conventions heading follows a blank line and all source bytes survive
