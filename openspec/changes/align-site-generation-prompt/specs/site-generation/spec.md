## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Verifiable generation instructions

The master prompt SHALL require server redirects, canonical route checks, context-aware image alternatives, safe offline defaults and rendered evidence.

#### Scenario: Moved route

- **WHEN** a route moves
- **THEN** the prompt requires an HTTP redirect to a matching page and a negative control

#### Scenario: Private browsing state

- **WHEN** a private route is visited offline
- **THEN** the prompt prohibits serving another user's cached content
