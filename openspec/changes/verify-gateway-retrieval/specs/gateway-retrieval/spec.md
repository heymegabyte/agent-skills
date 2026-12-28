## Purpose

Keep multilingual search relevant and exact skill names discoverable while exposing source read failures to installed clients.

## ADDED Requirements

### Requirement: Consistent search and rule text

The gateway SHALL preserve searchable Unicode words, keep exact names addressable, avoid repeated-token score inflation and report failed rule reads.

#### Scenario: Repeated terms

- **WHEN** the query repeats the only matching word among three distinct terms
- **THEN** that single match still falls below the half-query threshold

#### Scenario: Missing source

- **WHEN** a selected rule no longer exists
- **THEN** the tool reports an error without presenting cached text as authoritative content

#### Scenario: Packaged server

- **WHEN** the gateway is built and installed from its package
- **THEN** the three tools work over stdio against an explicitly configured catalog
