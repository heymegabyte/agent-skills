## Purpose

Keep local environment files out of source control and release archives while preserving safe configuration examples.

## ADDED Requirements

### Requirement: Private local configuration

The repository SHALL ignore local environment variants and omit them from npm and JSR artifacts, including nested paths.

#### Scenario: Local file under a published directory

- **WHEN** a local configuration sits beside a publishable module
- **THEN** exclude the local file and retain the module

#### Scenario: Contributor placeholder

- **WHEN** the commented reference contains a populated or malformed assignment
- **THEN** reject the reference without printing its contents
