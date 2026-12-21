## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Evaluate active document evidence

The portable validators SHALL inspect active static markup and resolve local references in page context.

#### Scenario: Metadata

- **WHEN** a page contains hidden examples and reordered attributes
- **THEN** only active tags count and attribute order does not matter

#### Scenario: Scoped structured data

- **WHEN** a public page provides one meaningful typed graph
- **THEN** the checks accept it without unrelated site-wide types and reject empty or malformed markup

#### Scenario: Local routes

- **WHEN** a build references a local document or file
- **THEN** resolve from the page URL and fail on a missing destination, empty build or unusable supplied manifest
