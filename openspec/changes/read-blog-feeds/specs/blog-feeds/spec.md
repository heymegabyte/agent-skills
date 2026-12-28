## Purpose

Import complete, attributed articles from supplied or discovered feeds and reject partial collections before editing begins.

## ADDED Requirements

### Requirement: Complete feed records

The importer SHALL return a nonempty collection of normalized records or reject the read before editorial processing.

#### Scenario: Direct source

- **WHEN** the supplied URL contains a collection path and query
- **THEN** the first request retains that path and query and resolves relative URLs

#### Scenario: Feed discovery

- **WHEN** a site root has a conventional RSS, Atom or Squarespace feed
- **THEN** discovery yields plain article text, attribution, UTC dates and optional hero references

#### Scenario: Incomplete collection

- **WHEN** a feed is oversized, malformed, empty or contains a record missing required content
- **THEN** no partial set is returned
