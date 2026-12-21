## Purpose

Recommend a consistent project agent subset from an explicit choice or local project evidence.

## ADDED Requirements

### Requirement: Select the intended project

The CLI SHALL inspect the current directory by default and honor a single explicit supported project type without reading project files. Invalid arguments SHALL fail without a recommendation.

#### Scenario: No arguments

- **WHEN** the current directory contains a CLI package
- **THEN** the recommended agents reflect the package in that directory

#### Scenario: Explicit profile

- **WHEN** a supported project type is supplied
- **THEN** the CLI emits that profile directly

### Requirement: Evaluate reliable evidence

The CLI SHALL prioritize backend or application evidence over generic deployment markers and reject unreadable or malformed package metadata.

#### Scenario: Worker with a database

- **WHEN** a project contains Wrangler configuration and a database dependency
- **THEN** it receives the application profile

#### Scenario: Unusable package data

- **WHEN** the manifest cannot be read as a valid package object
- **THEN** the CLI reports an error without printing the manifest or a recommendation
