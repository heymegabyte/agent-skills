## Purpose

Give installed QA and skill mapping commands the same schema checks and diagnostics available in a source checkout.

## ADDED Requirements

### Requirement: Installed schema checking

The packaged QA and skill map commands SHALL load their shared schema validator under node_modules and report the same validation results as source commands.

#### Scenario: Installed starter

- **WHEN** the installed QA command sees the unfilled template
- **THEN** it reports invalid evidence through its JSON interface

#### Scenario: Utility sources

- **WHEN** a package omits a reviewed utility or its guide
- **THEN** package verification fails
