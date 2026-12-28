## Purpose

Return current, approved pages for the requested site in search rank order and confirm indexing before reporting success.

## ADDED Requirements

### Requirement: Search current public pages

The guide SHALL scope retrieval to the server-selected site and return only currently published documents in provider order.

#### Scenario: An outdated result outranks a live page

- **WHEN** the provider returns retired or foreign keys before valid matches
- **THEN** only current public pages appear, once each, with their approved text

#### Scenario: Indexing did not complete

- **WHEN** the upload returns a non-completed status
- **THEN** the job fails without recording successful indexing
