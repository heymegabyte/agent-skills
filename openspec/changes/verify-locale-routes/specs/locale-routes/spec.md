## Purpose

Publish complete translation groups with consistent language, direction and reciprocal links across locales.

## ADDED Requirements

### Requirement: Build coherent locale routes

The guide SHALL emit reciprocal links, directions and language metadata only for complete, reviewed localized routes.

#### Scenario: One translation is incomplete

- **WHEN** a required title is blank
- **THEN** the build rejects the group before publication
