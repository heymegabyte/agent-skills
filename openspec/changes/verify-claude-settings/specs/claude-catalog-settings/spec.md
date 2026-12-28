## Purpose

Show the operator’s current checkout and Git state in Claude while retaining native file discovery.

## ADDED Requirements

### Requirement: Accurate workspace feedback

The catalog SHALL show the current directory and observed Git state without fixed inventory totals and SHALL preserve built-in path lookup.

#### Scenario: Switched checkout

- **WHEN** the current checkout differs from the launch folder
- **THEN** the displayed directory and branch describe the current checkout

#### Scenario: Detached or absent checkout

- **WHEN** the current folder has no active branch
- **THEN** show the short revision when available and a neutral marker outside Git

#### Scenario: Path lookup

- **WHEN** a matching filename occurs beyond the first hundred files
- **THEN** the catalog leaves lookup to the client's native search
