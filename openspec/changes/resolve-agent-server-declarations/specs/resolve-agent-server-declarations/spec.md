## Purpose

Resolve agent declarations against exact user registration names.

## ADDED Requirements

### Requirement: Resolve agent declarations against exact user registration names.

The inventory SHALL prefer exact matches and return a failing status for missing servers in both output modes.

#### Scenario: a declared server and a longer name both exist

- **WHEN** a declared server and a longer name both exist
- **THEN** select the exact server and preserve inline declarations without their configuration
